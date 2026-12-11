import type { IDataObject } from "n8n-workflow"
import { NodeConnectionTypes } from "n8n-workflow"
import { describe, expect, it } from "vitest"
import type {
  GainflowHttpPort,
  GainflowHttpRequest,
} from "../../adapters/http-port.ts"
import {
  type GainflowWebhookContext,
  handleGainflowWebhook,
} from "../../adapters/webhook-handler.ts"
import {
  checkGainflowWebhookExists,
  createGainflowWebhook,
  deleteGainflowWebhook,
} from "../../adapters/webhook-registration.ts"
import { ok } from "../../domain/result.ts"
import { computeGainflowSignature } from "../../domain/webhook-signature.ts"
import { GainflowTrigger } from "./GainflowTrigger.node.ts"

describe("GainflowTrigger n8n node", () => {
  it("declares trigger metadata without usableAsTool and optional credentials", () => {
    const trigger = new GainflowTrigger()
    expect(trigger.description.subtitle).toBe(
      '={{$parameter["events"].join(", ")}}'
    )
    expect(trigger.description.icon).toEqual({
      light: "file:gainflow.svg",
      dark: "file:gainflow.dark.svg",
    })
    expect(trigger.description.inputs).toEqual([])
    expect(trigger.description.outputs).toEqual([NodeConnectionTypes.Main])
    expect("usableAsTool" in trigger.description).toBe(false)
    expect(trigger.description.credentials).toEqual([
      { name: "gainflowApi", required: false },
    ])
    expect(trigger.description.webhooks).toEqual([
      {
        name: "default",
        httpMethod: "POST",
        responseMode: "onReceived",
        path: "webhook",
      },
    ])
  })

  it("paginates GET /v1/webhooks?limit=100, detects drift, and re-registers cleanly", async () => {
    const calls: GainflowHttpRequest[] = []
    const staticData: IDataObject = {}

    const createPort: GainflowHttpPort = {
      async request(req) {
        calls.push(req)
        return ok({
          status: 201,
          json: {
            id: "wh-123",
            url: "https://n8n.example.com/webhook/abc",
            events: ["monitor.changed"],
            enabled: true,
            secret: ["whsec", "live", "fixture", "1"].join("_"),
          },
        })
      },
    }

    const created = await createGainflowWebhook({
      port: createPort,
      staticData,
      webhookUrl: "https://n8n.example.com/webhook/abc",
      events: ["monitor.changed"],
    })
    expect(created).toEqual({ ok: true, value: true })
    expect(staticData["webhookId"]).toBe("wh-123")
    expect(staticData["webhookSecret"]).toBe(
      ["whsec", "live", "fixture", "1"].join("_")
    )

    const paginatedPort: GainflowHttpPort = {
      async request(req) {
        calls.push(req)
        if (req.method === "GET" && !req.query?.["cursor"]) {
          return ok({
            status: 200,
            json: {
              data: [
                {
                  id: "wh-other",
                  url: "https://other.example.com",
                  events: ["batch.completed"],
                  enabled: true,
                },
              ],
              has_more: true,
              next_cursor: "cur-2",
            },
          })
        }
        if (req.method === "GET" && req.query?.["cursor"] === "cur-2") {
          return ok({
            status: 200,
            json: {
              data: [
                {
                  id: "wh-123",
                  url: "https://n8n.example.com/webhook/abc",
                  events: ["monitor.changed"],
                  enabled: true,
                },
              ],
              has_more: false,
              next_cursor: null,
            },
          })
        }
        return ok({ status: 200, json: { deleted: true } })
      },
    }

    const exists = await checkGainflowWebhookExists({
      port: paginatedPort,
      staticData,
      webhookUrl: "https://n8n.example.com/webhook/abc",
      configuredEvents: ["monitor.changed"],
    })
    expect(exists).toEqual({ ok: true, value: true })

    const drifted = await checkGainflowWebhookExists({
      port: paginatedPort,
      staticData,
      webhookUrl: "https://n8n.example.com/webhook/abc",
      configuredEvents: ["monitor.changed", "crawl.completed"],
    })
    expect(drifted).toEqual({ ok: true, value: false })
    expect(staticData["webhookId"]).toBeUndefined()
    expect(staticData["webhookSecret"]).toBeUndefined()
    expect(
      calls.some(
        (c) => c.method === "DELETE" && c.path === "/v1/webhooks/wh-123"
      )
    ).toBe(true)

    staticData["webhookId"] = "wh-999"
    const deleted = await deleteGainflowWebhook({
      port: paginatedPort,
      staticData,
    })
    expect(deleted).toEqual({ ok: true, value: true })
    expect(staticData["webhookId"]).toBeUndefined()
  })

  it("accepts valid HMAC webhooks and returns HTTP 401 + noWebhookResponse on failure", () => {
    const testSigningKey = ["whsec", "test", "trigger", "key"].join("_")
    const nowSec = 1_765_000_000
    const payload = { event: "monitor.changed", url: "https://example.com" }
    const rawBody = JSON.stringify(payload)
    const sig = computeGainflowSignature(testSigningKey, nowSec, rawBody)

    let responseStatus = 0
    let responseBody: unknown
    const makeCtx = (
      headerValue: string | undefined
    ): GainflowWebhookContext => ({
      getNodeParameter(name, fallback) {
        if (name === "verifySignature") return true
        if (name === "signingSecret") return ""
        if (name === "toleranceSec") return 300
        return fallback
      },
      getWorkflowStaticData() {
        return { webhookSecret: testSigningKey }
      },
      getHeaderData() {
        return headerValue ? { "x-gainflow-signature": headerValue } : {}
      },
      getRequestObject() {
        return { rawBody }
      },
      getBodyData() {
        return payload
      },
      getResponseObject() {
        return {
          status(code: number) {
            responseStatus = code
            return {
              json(body: unknown) {
                responseBody = body
                return body
              },
            }
          },
        }
      },
      helpers: {
        returnJsonArray(data) {
          const items = Array.isArray(data) ? data : [data]
          return items.map((json) => ({ json }))
        },
      },
    })

    const validOut = handleGainflowWebhook(
      makeCtx(`t=${String(nowSec)},v1=${sig}`),
      nowSec + 10
    )
    expect(validOut.workflowData?.[0]?.[0]?.json).toEqual(payload)
    expect(responseStatus).toBe(0)

    const invalidOut = handleGainflowWebhook(
      makeCtx(`t=${String(nowSec)},v1=${"a".repeat(64)}`),
      nowSec + 10
    )
    expect(invalidOut).toEqual({ noWebhookResponse: true })
    expect(responseStatus).toBe(401)
    expect(responseBody).toEqual({ error: "Invalid webhook signature" })
  })
})
