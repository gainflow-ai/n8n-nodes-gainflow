import { describe, expect, it } from "vitest"
import { executeOperation } from "../../adapters/execute-operation.ts"
import type {
  GainflowHttpPort,
  GainflowHttpRequest,
} from "../../adapters/http-port.ts"
import type { GainflowParamReader } from "../../adapters/param-readers.ts"
import { OPERATIONS_BY_RESOURCE } from "../../domain/operation-names.ts"
import { ok } from "../../domain/result.ts"
import { Gainflow } from "./Gainflow.node.ts"

const ID = "019a0000-0000-7000-8000-000000000040"

function reader(params: Record<string, unknown>): GainflowParamReader {
  return {
    getNodeParameter(name, _i, fallback) {
      return name in params ? params[name] : fallback
    },
  }
}

function recordingPort(
  answer: (req: GainflowHttpRequest) => unknown = () => ({ ok: true })
): { port: GainflowHttpPort; calls: GainflowHttpRequest[] } {
  const calls: GainflowHttpRequest[] = []
  return {
    calls,
    port: {
      async request(req) {
        calls.push(req)
        return ok({ status: 200, json: answer(req) })
      },
    },
  }
}

describe("Gainflow node operations", () => {
  const properties = new Gainflow().description.properties

  it("lists every resource and each of its operations in the dropdowns", () => {
    const resources = properties.find((p) => p.name === "resource")
    expect(
      resources?.options?.map((o) => ("value" in o ? o.value : ""))
    ).toEqual([
      "account",
      "batch",
      "brand",
      "crawl",
      "map",
      "monitor",
      "scrape",
      "search",
    ])
    for (const [resource, operations] of Object.entries(
      OPERATIONS_BY_RESOURCE
    )) {
      const dropdown = properties.find(
        (p) =>
          p.name === "operation" &&
          p.displayOptions?.show?.["resource"]?.includes(resource)
      )
      const values = (dropdown?.options ?? []).map((o) =>
        "value" in o ? o.value : ""
      )
      expect([...values].sort()).toEqual([...operations].sort())
      for (const option of dropdown?.options ?? []) {
        expect("action" in option && option.action).toBeTruthy()
        expect("description" in option && option.description).toBeTruthy()
      }
    }
  })

  it("keeps the saved values of the original operations", () => {
    const brand = OPERATIONS_BY_RESOURCE["brand"]
    expect(brand).toEqual(expect.arrayContaining(["lookup", "kybAudit"]))
    expect(OPERATIONS_BY_RESOURCE["scrape"]).toEqual(["scrapeUrl"])
    expect(OPERATIONS_BY_RESOURCE["search"]).toEqual(["webSearch"])
    expect(OPERATIONS_BY_RESOURCE["monitor"]).toContain("create")
  })

  it("never shows Stealth in a dropdown and prices Complex from the constants", () => {
    const text = JSON.stringify(properties)
    const names = properties.flatMap((p) =>
      (p.options ?? []).map((o) => ("name" in o ? String(o.name) : ""))
    )
    expect(names).not.toContain("Stealth")
    const proxy = properties.find(
      (p) => p.name === "proxy" && p.type === "options"
    )
    const complex = proxy?.options?.find(
      (o) => "value" in o && o.value === "stealth"
    )
    expect(complex && "name" in complex && complex.name).toBe("Complex")
    expect(complex && "description" in complex && complex.description).toBe(
      "For pages that need a full browser (2 credits a page)"
    )
    expect(/bypass|unblock|captcha|live web/i.test(text)).toBe(false)
  })

  it("routes each new operation to its endpoint", async () => {
    const cases: [Record<string, unknown>, string, string][] = [
      [
        { resource: "account", operation: "getBalance" },
        "GET",
        "/v1/account/balance",
      ],
      [
        {
          resource: "map",
          operation: "mapSite",
          url: "https://gainflow.ai",
          maxUrls: 20,
        },
        "POST",
        "/v1/map",
      ],
      [
        {
          resource: "crawl",
          operation: "start",
          url: "https://docs.gainflow.ai",
          maxPages: 2,
        },
        "POST",
        "/v1/crawl",
      ],
      [
        { resource: "crawl", operation: "get", crawlId: ID, limit: 10 },
        "GET",
        `/v1/crawls/${ID}`,
      ],
      [
        { resource: "crawl", operation: "cancel", crawlId: ID },
        "POST",
        `/v1/crawls/${ID}/cancel`,
      ],
      [
        {
          resource: "batch",
          operation: "create",
          urls: "https://gainflow.ai\nhttps://docs.gainflow.ai",
        },
        "POST",
        "/v1/batches",
      ],
      [
        { resource: "batch", operation: "get", batchId: ID },
        "GET",
        `/v1/batches/${ID}`,
      ],
      [
        { resource: "batch", operation: "cancel", batchId: ID },
        "POST",
        `/v1/batches/${ID}/cancel`,
      ],
      [
        { resource: "monitor", operation: "get", monitorId: ID },
        "GET",
        `/v1/monitors/${ID}`,
      ],
      [
        { resource: "monitor", operation: "list", limit: 5 },
        "GET",
        "/v1/monitors",
      ],
      [
        { resource: "monitor", operation: "delete", monitorId: ID },
        "DELETE",
        `/v1/monitors/${ID}`,
      ],
      [
        { resource: "monitor", operation: "run", monitorId: ID },
        "POST",
        `/v1/monitors/${ID}/run`,
      ],
      [
        { resource: "monitor", operation: "events", monitorId: ID },
        "GET",
        `/v1/monitors/${ID}/events`,
      ],
      [
        {
          resource: "brand",
          operation: "batchLookup",
          domains: "stripe.com\nlinear.app",
        },
        "POST",
        "/v1/brands/batch",
      ],
      [
        { resource: "brand", operation: "lookup", email: "founder@stripe.com" },
        "POST",
        "/v1/brands/lookup",
      ],
    ]
    for (const [params, method, path] of cases) {
      const { port, calls } = recordingPort()
      const res = await executeOperation(reader(params), 0, port)
      expect(res.ok, JSON.stringify(params)).toBe(true)
      expect(calls[0]?.method).toBe(method)
      expect(calls[0]?.path).toBe(path)
    }
  })

  it("passes the proxy value stealth when Complex is picked", async () => {
    const { port, calls } = recordingPort()
    await executeOperation(
      reader({
        resource: "crawl",
        operation: "start",
        url: "https://docs.gainflow.ai",
        proxy: "stealth",
      }),
      0,
      port
    )
    expect(calls[0]?.body?.["proxy"]).toBe("stealth")
  })

  it("rejects an unknown operation and a bad ID without calling the API", async () => {
    const { port, calls } = recordingPort()
    const unknown = await executeOperation(
      reader({ resource: "crawl", operation: "pause" }),
      0,
      port
    )
    expect(unknown.ok).toBe(false)
    const badId = await executeOperation(
      reader({ resource: "monitor", operation: "delete", monitorId: "abc" }),
      0,
      port
    )
    expect(badId.ok).toBe(false)
    expect(calls).toHaveLength(0)
  })

  it("returns all rows of a list by following next_cursor", async () => {
    const pages: Record<string, unknown> = {
      first: {
        data: [{ id: "a" }, { id: "b" }],
        has_more: true,
        next_cursor: "c2",
      },
      c2: { data: [{ id: "c" }], has_more: false, next_cursor: null },
    }
    const { port, calls } = recordingPort(
      (req) => pages[req.query?.["cursor"] ?? "first"]
    )
    const res = await executeOperation(
      reader({ resource: "monitor", operation: "list", returnAll: true }),
      0,
      port
    )
    expect(res).toEqual({
      ok: true,
      value: {
        data: [{ id: "a" }, { id: "b" }, { id: "c" }],
        has_more: false,
        next_cursor: null,
      },
    })
    expect(calls).toHaveLength(2)
    expect(calls[1]?.query).toEqual({ limit: "100", cursor: "c2" })
  })

  it("compares with the last read only when the switch is on", async () => {
    const sent = async (params: Record<string, unknown>) => {
      const { port, calls } = recordingPort()
      const res = await executeOperation(reader(params), 0, port)
      return { res, value: calls[0]?.body?.["change_tracking"] }
    }
    const scrape = {
      resource: "scrape",
      operation: "scrapeUrl",
      url: "https://gainflow.ai/pricing",
    }
    const batch = {
      resource: "batch",
      operation: "create",
      urls: "https://gainflow.ai/pricing",
    }
    for (const base of [scrape, batch]) {
      expect((await sent(base)).value).toBeUndefined()
      expect((await sent({ ...base, changeTracking: true })).value).toBe(true)
      expect(
        (
          await sent({
            ...base,
            changeTracking: true,
            changeTrackingTag: " weekly ",
          })
        ).value
      ).toEqual({ tag: "weekly" })
      // A tag left from before the switch was turned off does nothing.
      expect(
        (await sent({ ...base, changeTrackingTag: "weekly" })).value
      ).toBeUndefined()
      const bad = await sent({
        ...base,
        changeTracking: true,
        changeTrackingTag: "not a tag",
      })
      expect(bad.res.ok).toBe(false)
      expect(bad.value).toBeUndefined()
    }
    for (const resource of ["scrape", "batch"]) {
      const tag = properties.find(
        (p) =>
          p.name === "changeTrackingTag" &&
          p.displayOptions?.show?.["resource"]?.includes(resource)
      )
      expect(tag?.displayOptions?.show?.["changeTracking"]).toEqual([true])
    }
  })

  it("keeps the other fields of a batch when returning all items", async () => {
    const pages: Record<string, unknown> = {
      first: {
        id: ID,
        status: "completed",
        items: [{ item_index: 0 }],
        has_more: true,
        next_cursor: "n",
      },
      n: {
        id: ID,
        status: "completed",
        items: [{ item_index: 1 }],
        has_more: false,
        next_cursor: null,
      },
    }
    const { port } = recordingPort(
      (req) => pages[req.query?.["cursor"] ?? "first"]
    )
    const res = await executeOperation(
      reader({
        resource: "batch",
        operation: "get",
        batchId: ID,
        returnAll: true,
      }),
      0,
      port
    )
    expect(res.ok && res.value).toMatchObject({
      id: ID,
      status: "completed",
      items: [{ item_index: 0 }, { item_index: 1 }],
      has_more: false,
    })
  })
})
