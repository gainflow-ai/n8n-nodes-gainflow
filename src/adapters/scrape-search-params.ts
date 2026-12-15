import {
  buildScrapeUrlRequest,
  buildWebSearchRequest,
  type HttpOperationRequest,
} from "../domain/requests.ts"
import type { GainflowNodeError, Result } from "../domain/result.ts"
import {
  OCR_MODES,
  PROXY_MODES,
  SEARCH_CATEGORIES,
  SEARCH_FRESHNESS,
} from "./option-values.ts"
import {
  boolParam,
  enumParam,
  type GainflowParamReader,
  numParam,
  optStrParam,
  parsePairsParam,
  strArrayParam,
  strParam,
} from "./param-readers.ts"

export function buildScrapeOperationRequest(
  ctx: GainflowParamReader,
  itemIndex: number
): Result<HttpOperationRequest, GainflowNodeError> {
  return buildScrapeUrlRequest({
    url: strParam(ctx, "url", itemIndex),
    formats: strArrayParam(ctx, "formats", itemIndex),
    onlyMainContent: boolParam(ctx, "onlyMainContent", itemIndex, true),
    maxTokens: numParam(ctx, "maxTokens", itemIndex),
    parse: parsePairsParam(ctx, itemIndex),
    extractPrompt: optStrParam(ctx, "extractPrompt", itemIndex),
    extractSchemaJson: optStrParam(ctx, "extractSchemaJson", itemIndex),
    ocr: enumParam(ctx, "ocr", itemIndex, OCR_MODES) ?? "auto",
    proxy: enumParam(ctx, "proxy", itemIndex, PROXY_MODES) ?? "auto",
    country: optStrParam(ctx, "country", itemIndex),
    maxAgeSec: numParam(ctx, "maxAgeSec", itemIndex),
    renderJs: boolParam(ctx, "renderJs", itemIndex, false),
    zdr: boolParam(ctx, "zdr", itemIndex, false),
    changeTracking: boolParam(ctx, "changeTracking", itemIndex, false),
    changeTrackingTag: optStrParam(ctx, "changeTrackingTag", itemIndex),
  })
}

export function buildSearchOperationRequest(
  ctx: GainflowParamReader,
  itemIndex: number
): Result<HttpOperationRequest, GainflowNodeError> {
  return buildWebSearchRequest({
    query: strParam(ctx, "query", itemIndex),
    limit: numParam(ctx, "limit", itemIndex),
    country: optStrParam(ctx, "country", itemIndex),
    language: optStrParam(ctx, "language", itemIndex),
    category: enumParam(ctx, "category", itemIndex, SEARCH_CATEGORIES),
    freshness: enumParam(ctx, "freshness", itemIndex, SEARCH_FRESHNESS),
    includeDomains: optStrParam(ctx, "includeDomains", itemIndex),
    excludeDomains: optStrParam(ctx, "excludeDomains", itemIndex),
    maxSnippetChars: numParam(ctx, "maxSnippetChars", itemIndex),
    scrapeResults: boolParam(ctx, "scrapeResults", itemIndex, false),
    zdr: boolParam(ctx, "zdr", itemIndex, false),
  })
}
