import { describe, expect, it } from "vitest"
import {
  buildAccountBalanceRequest,
  buildBatchCancelRequest,
  buildBatchCreateRequest,
  buildBatchGetRequest,
  buildBrandBatchRequest,
  buildBrandLookupRequest,
  buildCrawlCancelRequest,
  buildCrawlGetRequest,
  buildCrawlStartRequest,
  buildMapSiteRequest,
  buildMonitorCreateRequest,
  buildMonitorDeleteRequest,
  buildMonitorEventsRequest,
  buildMonitorGetRequest,
  buildMonitorListRequest,
  buildMonitorRunRequest,
} from "./requests.ts"
import { ErrorCode } from "./result.ts"

// Gainflow ids are UUIDv7.
const ID = "019a0000-0000-7000-8000-000000000040"

describe("map and account requests", () => {
  it("builds POST /v1/map with optional fields", () => {
    const res = buildMapSiteRequest({
      url: "https://docs.gainflow.ai",
      search: " webhooks ",
      limit: 50,
      includeSubdomains: true,
      country: "us",
    })
    expect(res).toEqual({
      ok: true,
      value: {
        method: "POST",
        path: "/v1/map",
        body: {
          url: "https://docs.gainflow.ai/",
          search: "webhooks",
          limit: 50,
          include_subdomains: true,
          country: "US",
        },
      },
    })
  })

  it("rejects a bad map URL, limit and country", () => {
    expect(buildMapSiteRequest({ url: "" }).ok).toBe(false)
    expect(buildMapSiteRequest({ url: "ftp://gainflow.ai" }).ok).toBe(false)
    expect(
      buildMapSiteRequest({ url: "https://gainflow.ai", limit: 5001 }).ok
    ).toBe(false)
    expect(
      buildMapSiteRequest({ url: "https://gainflow.ai", limit: 0 }).ok
    ).toBe(false)
    expect(
      buildMapSiteRequest({ url: "https://gainflow.ai", country: "USA" }).ok
    ).toBe(false)
  })

  it("builds GET /v1/account/balance", () => {
    expect(buildAccountBalanceRequest()).toEqual({
      ok: true,
      value: { method: "GET", path: "/v1/account/balance" },
    })
  })
})

describe("crawl requests", () => {
  it("builds POST /v1/crawl and maps every field to the API name", () => {
    const res = buildCrawlStartRequest({
      url: "https://docs.gainflow.ai",
      maxPages: 10,
      maxDepth: 1,
      includePaths: "/docs, /guides\n/api",
      excludePaths: "/blog",
      allowSubdomains: false,
      ignoreQueryParameters: true,
      formats: ["markdown", "links"],
      onlyMainContent: true,
      country: "pl",
      proxy: "stealth",
      maxAgeSec: 0,
      webhookId: ID,
    })
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.value.method).toBe("POST")
      expect(res.value.path).toBe("/v1/crawl")
      expect(res.value.body).toEqual({
        url: "https://docs.gainflow.ai/",
        formats: ["markdown", "links"],
        max_pages: 10,
        max_depth: 1,
        include_paths: ["/docs", "/guides", "/api"],
        exclude_paths: ["/blog"],
        allow_subdomains: false,
        ignore_query_parameters: true,
        only_main_content: true,
        country: "PL",
        proxy: "stealth",
        max_age_sec: 0,
        webhook_id: ID,
      })
    }
  })

  it("defaults formats to markdown and rejects bad input", () => {
    const res = buildCrawlStartRequest({ url: "https://gainflow.ai" })
    expect(res.ok && res.value.body?.["formats"]).toEqual(["markdown"])
    expect(
      buildCrawlStartRequest({ url: "https://gainflow.ai", maxPages: 501 }).ok
    ).toBe(false)
    expect(
      buildCrawlStartRequest({ url: "https://gainflow.ai", maxDepth: 6 }).ok
    ).toBe(false)
    expect(
      buildCrawlStartRequest({
        url: "https://gainflow.ai",
        formats: ["screenshot"],
      }).ok
    ).toBe(false)
    expect(
      buildCrawlStartRequest({ url: "https://gainflow.ai", webhookId: "nope" })
        .ok
    ).toBe(false)
    expect(
      buildCrawlStartRequest({
        url: "https://gainflow.ai",
        includePaths: Array.from({ length: 21 }, (_, i) => `/p${i}`),
      }).ok
    ).toBe(false)
  })

  it("builds get and cancel requests and validates the crawl ID", () => {
    const get = buildCrawlGetRequest({ crawlId: ID, limit: 20, cursor: "abc" })
    expect(get).toEqual({
      ok: true,
      value: {
        method: "GET",
        path: `/v1/crawls/${ID}`,
        query: { limit: "20", cursor: "abc" },
      },
    })
    const all = buildCrawlGetRequest({ crawlId: ID, returnAll: true })
    expect(all.ok && all.value.collectAll).toEqual({ listKey: "pages" })
    expect(buildCrawlCancelRequest(ID)).toEqual({
      ok: true,
      value: { method: "POST", path: `/v1/crawls/${ID}/cancel` },
    })
    const bad = buildCrawlGetRequest({ crawlId: "../x" })
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.error.code).toBe(ErrorCode.ValidationError)
    expect(buildCrawlCancelRequest("").ok).toBe(false)
  })
})

describe("batch requests", () => {
  it("builds POST /v1/batches from one URL per line", () => {
    const res = buildBatchCreateRequest({
      urls: "https://gainflow.ai/pricing\n\n https://docs.gainflow.ai \n",
      formats: ["markdown", "html"],
      onlyMainContent: false,
      proxy: "auto",
      maxAgeSec: 3600,
      zdr: false,
      webhookId: ID,
    })
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.value.path).toBe("/v1/batches")
      expect(res.value.body).toEqual({
        urls: ["https://gainflow.ai/pricing", "https://docs.gainflow.ai/"],
        formats: ["markdown", "html"],
        only_main_content: false,
        proxy: "auto",
        max_age_sec: 3600,
        zdr: false,
        webhook_id: ID,
      })
    }
  })

  it("keeps commas inside a URL and rejects empty, bad and oversized lists", () => {
    const comma = buildBatchCreateRequest({
      urls: "https://gainflow.ai/search?q=a,b",
    })
    expect(comma.ok && comma.value.body?.["urls"]).toEqual([
      "https://gainflow.ai/search?q=a,b",
    ])
    expect(buildBatchCreateRequest({ urls: "  \n " }).ok).toBe(false)
    expect(buildBatchCreateRequest({ urls: "gainflow.ai" }).ok).toBe(false)
    const tooMany = Array.from(
      { length: 10_001 },
      (_, i) => `https://gainflow.ai/p${i}`
    )
    expect(buildBatchCreateRequest({ urls: tooMany }).ok).toBe(false)
    expect(
      buildBatchCreateRequest({
        urls: "https://gainflow.ai",
        formats: ["screenshot"],
      }).ok
    ).toBe(false)
  })

  it("builds get and cancel requests", () => {
    const get = buildBatchGetRequest({ batchId: ID })
    expect(get).toEqual({
      ok: true,
      value: {
        method: "GET",
        path: `/v1/batches/${ID}`,
        query: { limit: "50" },
      },
    })
    const all = buildBatchGetRequest({ batchId: ID, returnAll: true })
    expect(all.ok && all.value.collectAll).toEqual({ listKey: "items" })
    expect(all.ok && all.value.query).toEqual({ limit: "100" })
    expect(buildBatchGetRequest({ batchId: ID, limit: 101 }).ok).toBe(false)
    expect(buildBatchCancelRequest(ID)).toEqual({
      ok: true,
      value: { method: "POST", path: `/v1/batches/${ID}/cancel` },
    })
    expect(buildBatchCancelRequest("x").ok).toBe(false)
  })
})

describe("monitor management requests", () => {
  it("builds get, delete and run requests by monitor ID", () => {
    expect(buildMonitorGetRequest({ monitorId: ID })).toEqual({
      ok: true,
      value: { method: "GET", path: `/v1/monitors/${ID}` },
    })
    expect(buildMonitorDeleteRequest({ monitorId: ID })).toEqual({
      ok: true,
      value: { method: "DELETE", path: `/v1/monitors/${ID}` },
    })
    expect(buildMonitorRunRequest({ monitorId: ID })).toEqual({
      ok: true,
      value: { method: "POST", path: `/v1/monitors/${ID}/run` },
    })
    for (const build of [
      buildMonitorGetRequest,
      buildMonitorDeleteRequest,
      buildMonitorRunRequest,
    ]) {
      expect(build({ monitorId: "" }).ok).toBe(false)
      expect(build({ monitorId: "abc/../def" }).ok).toBe(false)
    }
  })

  it("builds list and events requests with limit, cursor and return all", () => {
    expect(buildMonitorListRequest({ limit: 10 })).toEqual({
      ok: true,
      value: { method: "GET", path: "/v1/monitors", query: { limit: "10" } },
    })
    const all = buildMonitorListRequest({ returnAll: true, cursor: "ignored" })
    expect(all).toEqual({
      ok: true,
      value: {
        method: "GET",
        path: "/v1/monitors",
        query: { limit: "100" },
        collectAll: { listKey: "data" },
      },
    })
    expect(
      buildMonitorEventsRequest({ monitorId: ID, limit: 5, cursor: " c1 " })
    ).toEqual({
      ok: true,
      value: {
        method: "GET",
        path: `/v1/monitors/${ID}/events`,
        query: { limit: "5", cursor: "c1" },
      },
    })
    expect(buildMonitorEventsRequest({ monitorId: "x" }).ok).toBe(false)
    expect(buildMonitorListRequest({ limit: 0 }).ok).toBe(false)
    expect(buildMonitorListRequest({ limit: 2.5 }).ok).toBe(false)
  })

  it("accepts UUIDv7 webhook IDs when creating a monitor", () => {
    const res = buildMonitorCreateRequest({
      url: "https://gainflow.ai/pricing",
      webhookId: ID,
    })
    expect(res.ok && res.value.body?.["webhook_id"]).toBe(ID)
  })
})

describe("brand email and batch requests", () => {
  it("sends a work email when no domain or URL is given", () => {
    const res = buildBrandLookupRequest({
      email: " founder@stripe.com ",
      include: ["styleguide"],
    })
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.value.path).toBe("/v1/brands/lookup")
      expect(res.value.body).toMatchObject({ email: "founder@stripe.com" })
      expect(res.value.body?.["domain"]).toBeUndefined()
    }
  })

  it("prefers domain or URL over email and reads the domain of an email for DESIGN.md", () => {
    const withDomain = buildBrandLookupRequest({
      domain: "stripe.com",
      email: "founder@linear.app",
    })
    expect(withDomain.ok && withDomain.value.body?.["email"]).toBeUndefined()

    const md = buildBrandLookupRequest({
      email: "founder@www.linear.app",
      format: "design_md",
    })
    expect(md.ok && md.value.path).toBe("/v1/brands/linear.app")
    expect(md.ok && md.value.designMdDomain).toBe("linear.app")
  })

  it("rejects an invalid email and an empty target", () => {
    expect(buildBrandLookupRequest({ email: "not-an-email" }).ok).toBe(false)
    expect(buildBrandLookupRequest({ email: "a@b" }).ok).toBe(false)
    expect(buildBrandLookupRequest({}).ok).toBe(false)
  })

  it("builds POST /v1/brands/batch with up to 25 unique domains", () => {
    const res = buildBrandBatchRequest({
      domains: "https://www.stripe.com/pricing, linear.app\nSTRIPE.com",
      include: ["styleguide", "kyb"],
      country: "us",
      maxAgeSec: 0,
      refresh: false,
      zdr: false,
    })
    expect(res).toEqual({
      ok: true,
      value: {
        method: "POST",
        path: "/v1/brands/batch",
        body: {
          domains: ["stripe.com", "linear.app"],
          include: ["styleguide", "kyb"],
          country: "US",
          max_age_sec: 0,
          refresh: false,
          zdr: false,
        },
      },
    })
    const defaults = buildBrandBatchRequest({ domains: "stripe.com" })
    expect(defaults.ok && defaults.value.body?.["include"]).toEqual([
      "styleguide",
    ])
  })

  it("rejects empty, invalid and oversized domain lists", () => {
    expect(buildBrandBatchRequest({ domains: " " }).ok).toBe(false)
    expect(buildBrandBatchRequest({ domains: "not a domain" }).ok).toBe(false)
    const twentySix = Array.from({ length: 26 }, (_, i) => `site${i}.com`)
    expect(buildBrandBatchRequest({ domains: twentySix }).ok).toBe(false)
    const twentyFive = twentySix.slice(0, 25)
    expect(buildBrandBatchRequest({ domains: twentyFive }).ok).toBe(true)
  })
})
