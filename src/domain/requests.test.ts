import { describe, expect, it } from "vitest"
import {
  buildBrandLookupRequest,
  buildKybAuditRequest,
  buildMonitorCreateRequest,
  buildScrapeUrlRequest,
  buildWebSearchRequest,
} from "./requests.ts"
import { ErrorCode } from "./result.ts"

describe("Gainflow n8n request builders", () => {
  it("builds POST /v1/brands/lookup for json format and GET /v1/brands/:domain for design_md", () => {
    const jsonReq = buildBrandLookupRequest({
      domain: "www.Stripe.com",
      include: ["styleguide", "kyb"],
      format: "json",
      country: "us",
      maxAgeSec: 3600,
      refresh: true,
    })
    expect(jsonReq.ok).toBe(true)
    if (jsonReq.ok) {
      expect(jsonReq.value).toEqual({
        method: "POST",
        path: "/v1/brands/lookup",
        body: {
          domain: "stripe.com",
          include: ["styleguide", "kyb"],
          format: "json",
          country: "US",
          max_age_sec: 3600,
          refresh: true,
        },
      })
    }

    const mdReq = buildBrandLookupRequest({
      url: "https://www.linear.app/features",
      include: ["styleguide"],
      format: "design_md",
      zdr: true,
    })
    expect(mdReq.ok).toBe(true)
    if (mdReq.ok) {
      expect(mdReq.value).toEqual({
        method: "GET",
        path: "/v1/brands/linear.app",
        query: {
          include: "styleguide",
          format: "design_md",
          zdr: "true",
        },
        acceptMarkdown: true,
        designMdDomain: "linear.app",
      })
    }
  })

  it("validates brand target and country", () => {
    const missing = buildBrandLookupRequest({})
    expect(missing.ok).toBe(false)
    if (!missing.ok) expect(missing.error.code).toBe(ErrorCode.ValidationError)

    const badCountry = buildBrandLookupRequest({
      domain: "stripe.com",
      country: "USA",
    })
    expect(badCountry.ok).toBe(false)
  })

  it("builds KYB audit requests with optional styleguide", () => {
    const kybOnly = buildKybAuditRequest({ domain: "adyen.com" })
    expect(kybOnly.ok).toBe(true)
    if (kybOnly.ok) {
      expect(kybOnly.value.body?.["include"]).toEqual(["kyb"])
    }

    const withStyle = buildKybAuditRequest({
      domain: "adyen.com",
      includeStyleguide: true,
    })
    expect(withStyle.ok).toBe(true)
    if (withStyle.ok) {
      expect(withStyle.value.body?.["include"]).toEqual(["styleguide", "kyb"])
    }
  })

  it("builds scrape requests and rejects invalid extractSchemaJson strings", () => {
    const valid = buildScrapeUrlRequest({
      url: "https://example.com/pricing",
      formats: ["markdown", "structured"],
      onlyMainContent: true,
      maxTokens: 4000,
      parse: [{ key: "price", selector: ".price" }],
      extractPrompt: "Extract pricing tiers",
      extractSchemaJson:
        '{"type":"object","properties":{"plan":{"type":"string"}}}',
      ocr: "auto",
      proxy: "stealth",
      renderJs: true,
    })
    expect(valid.ok).toBe(true)
    if (valid.ok) {
      expect(valid.value.path).toBe("/v1/scrape")
      expect(valid.value.body).toMatchObject({
        url: "https://example.com/pricing",
        formats: ["markdown", "structured"],
        only_main_content: true,
        max_tokens: 4000,
        parse: { price: ".price" },
        extract: {
          prompt: "Extract pricing tiers",
          schema: { type: "object", properties: { plan: { type: "string" } } },
        },
        ocr: "auto",
        proxy: "stealth",
        render_js: true,
      })
    }

    const badJson = buildScrapeUrlRequest({
      url: "https://example.com",
      extractSchemaJson: "{not-json",
    })
    expect(badJson.ok).toBe(false)
    if (!badJson.ok) expect(badJson.error.code).toBe(ErrorCode.ValidationError)

    const arraySchema = buildScrapeUrlRequest({
      url: "https://example.com",
      extractSchemaJson: '["not-an-object"]',
    })
    expect(arraySchema.ok).toBe(false)
  })

  it("builds web search requests with domain filters and scrape_options", () => {
    const res = buildWebSearchRequest({
      query: "gainflow web scraping",
      limit: 10,
      country: "pl",
      language: "EN",
      category: "developer",
      freshness: "week",
      includeDomains: "gainflow.ai, docs.gainflow.ai",
      excludeDomains: "spam.example",
      maxSnippetChars: 1200,
      scrapeResults: true,
    })
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.value).toEqual({
        method: "POST",
        path: "/v1/search",
        body: {
          query: "gainflow web scraping",
          limit: 10,
          country: "PL",
          language: "en",
          category: "developer",
          freshness: "week",
          include_domains: ["gainflow.ai", "docs.gainflow.ai"],
          exclude_domains: ["spam.example"],
          max_snippet_chars: 1200,
          scrape_options: { formats: ["markdown"], only_main_content: true },
        },
      })
    }
  })

  it("enforces monitor interval floor, semantic prompt, and webhook UUID", () => {
    const tooFast = buildMonitorCreateRequest({
      url: "https://example.com",
      intervalSec: 60,
    })
    expect(tooFast.ok).toBe(false)

    const missingPrompt = buildMonitorCreateRequest({
      url: "https://example.com",
      diffMode: "semantic",
    })
    expect(missingPrompt.ok).toBe(false)

    const badWebhook = buildMonitorCreateRequest({
      url: "https://example.com",
      webhookId: "not-a-uuid",
    })
    expect(badWebhook.ok).toBe(false)

    const valid = buildMonitorCreateRequest({
      url: "https://example.com/pricing",
      name: "Pricing monitor",
      intervalSec: 300,
      diffMode: "semantic",
      prompt: "Alert when Pro tier price changes",
      when: "any_change",
      alertStyle: "before_after",
      proxy: "stealth",
      renderJs: true,
      country: "US",
      webhookId: "11111111-1111-4111-8111-111111111111",
    })
    expect(valid.ok).toBe(true)
    if (valid.ok) {
      expect(valid.value).toEqual({
        method: "POST",
        path: "/v1/monitors",
        body: {
          url: "https://example.com/pricing",
          name: "Pricing monitor",
          interval_sec: 300,
          diff_mode: "semantic",
          render_js: true,
          proxy: "stealth",
          prompt: "Alert when Pro tier price changes",
          when: "any_change",
          alert_message: { style: "before_after" },
          country: "US",
          webhook_id: "11111111-1111-4111-8111-111111111111",
        },
      })
    }
  })
})
