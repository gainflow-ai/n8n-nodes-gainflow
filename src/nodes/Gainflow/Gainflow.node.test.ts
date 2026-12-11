import { describe, expect, it } from "vitest"
import { executeOperation } from "../../adapters/execute-operation.ts"
import type {
  GainflowHttpPort,
  GainflowHttpRequest,
} from "../../adapters/http-port.ts"
import type { GainflowParamReader } from "../../adapters/param-readers.ts"
import { GainflowApi } from "../../credentials/GainflowApi.credentials.ts"
import { ErrorCode, err, ok } from "../../domain/result.ts"
import { Gainflow } from "./Gainflow.node.ts"

function createParamReader(
  params: Record<string, unknown>
): GainflowParamReader {
  return {
    getNodeParameter(
      name: string,
      _itemIndex: number,
      fallback?: unknown
    ): unknown {
      return name in params ? params[name] : fallback
    },
  }
}

describe("Gainflow n8n node & credentials", () => {
  it("declares required community node metadata and string-typed extractSchemaJson", () => {
    const cred = new GainflowApi()
    expect(cred.name).toBe("gainflowApi")
    expect(cred.documentationUrl).toBe(
      "https://docs.gainflow.ai/authentication"
    )
    expect(cred.icon).toEqual({
      light: "file:gainflow.svg",
      dark: "file:gainflow.dark.svg",
    })
    expect(cred.test.request.url).toBe("/v1/account/balance")

    const node = new Gainflow()
    expect(node.description.subtitle).toBe(
      '={{$parameter["operation"] + ": " + $parameter["resource"]}}'
    )
    expect(node.description.icon).toEqual({
      light: "file:gainflow.svg",
      dark: "file:gainflow.dark.svg",
    })
    expect(node.description.usableAsTool).toBe(true)

    const schemaField = node.description.properties.find(
      (p) => p.name === "extractSchemaJson"
    )
    expect(schemaField?.type).toBe("string")
    expect(
      node.description.properties.some((p) => p.type === ("json" as string))
    ).toBe(false)
  })

  it("executes brand DESIGN.md lookup returning { domain, design_md }", async () => {
    const recorded: GainflowHttpRequest[] = []
    const port: GainflowHttpPort = {
      async request(req) {
        recorded.push(req)
        return ok({
          status: 200,
          text: "# Stripe Design System\n\nPrimary: #635BFF",
        })
      },
    }
    const reader = createParamReader({
      resource: "brand",
      operation: "lookup",
      domain: "stripe.com",
      include: ["styleguide"],
      format: "design_md",
    })
    const res = await executeOperation(reader, 0, port)
    expect(res).toEqual({
      ok: true,
      value: {
        domain: "stripe.com",
        design_md: "# Stripe Design System\n\nPrimary: #635BFF",
      },
    })
    expect(recorded[0]?.path).toBe("/v1/brands/stripe.com")
    expect(recorded[0]?.acceptMarkdown).toBe(true)
  })

  it("executes KYB audit, scrape, search, and monitor operations and surfaces API errors", async () => {
    const recorded: GainflowHttpRequest[] = []
    const port: GainflowHttpPort = {
      async request(req) {
        recorded.push(req)
        if (req.path === "/v1/search") {
          return err({
            code: ErrorCode.InsufficientCredits,
            status: 402,
            title: "Insufficient credits",
            detail: "Top up credits to continue.",
            requestId: "req-402",
          })
        }
        return ok({ status: 200, json: { ok: true, path: req.path } })
      },
    }

    const kybRes = await executeOperation(
      createParamReader({
        resource: "brand",
        operation: "kybAudit",
        domain: "adyen.com",
        includeStyleguide: true,
      }),
      0,
      port
    )
    expect(kybRes.ok).toBe(true)
    expect(recorded[0]?.path).toBe("/v1/brands/lookup")

    const scrapeRes = await executeOperation(
      createParamReader({
        resource: "scrape",
        operation: "scrapeUrl",
        url: "https://example.com",
        formats: ["markdown"],
        parse: { pair: [{ key: "h1", selector: "h1" }] },
        extractSchemaJson: '{"type":"object"}',
      }),
      0,
      port
    )
    expect(scrapeRes.ok).toBe(true)
    expect(recorded[1]?.path).toBe("/v1/scrape")

    const searchRes = await executeOperation(
      createParamReader({
        resource: "search",
        operation: "webSearch",
        query: "gainflow",
      }),
      0,
      port
    )
    expect(searchRes.ok).toBe(false)
    if (!searchRes.ok) {
      expect(searchRes.error.status).toBe(402)
      expect(searchRes.error.code).toBe(ErrorCode.InsufficientCredits)
    }

    const monitorRes = await executeOperation(
      createParamReader({
        resource: "monitor",
        operation: "create",
        url: "https://example.com/pricing",
        intervalSec: 600,
        diffMode: "text",
      }),
      0,
      port
    )
    expect(monitorRes.ok).toBe(true)
    expect(recorded[3]?.path).toBe("/v1/monitors")
  })
})
