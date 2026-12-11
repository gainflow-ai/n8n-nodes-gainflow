import { buildPagedGetRequest, type PageInput } from "./paged-get-request.ts"
import {
  type HttpOperationRequest,
  parseAllowedFormats,
  parseBoundedInt,
  parseDomainList,
  parseOptionalCountry,
  parseOptionalWebhookId,
  parsePublicHttpUrl,
  parseUuid,
  type ProxyMode,
} from "./request-validators.ts"
import {
  err,
  type GainflowNodeError,
  type JsonObject,
  ok,
  type Result,
  validationError,
} from "./result.ts"

export const CRAWL_FORMATS = ["markdown", "html", "links"] as const
const MAX_PATH_FILTERS = 20

export interface CrawlStartInput {
  readonly url: string
  readonly maxPages?: number | undefined
  readonly maxDepth?: number | undefined
  readonly includePaths?: string | readonly string[] | undefined
  readonly excludePaths?: string | readonly string[] | undefined
  readonly allowSubdomains?: boolean | undefined
  readonly ignoreQueryParameters?: boolean | undefined
  readonly formats?: readonly string[] | undefined
  readonly onlyMainContent?: boolean | undefined
  readonly country?: string | undefined
  readonly proxy?: ProxyMode | undefined
  readonly maxAgeSec?: number | undefined
  readonly webhookId?: string | undefined
}

export interface CrawlGetInput extends PageInput {
  readonly crawlId: string
}

function parsePathFilters(
  raw: string | readonly string[] | undefined,
  fieldName: string
): Result<string[], GainflowNodeError> {
  const items = parseDomainList(raw)
  if (items.length > MAX_PATH_FILTERS || items.some((p) => p.length > 128)) {
    return err(
      validationError(
        `${fieldName} takes at most ${MAX_PATH_FILTERS} paths of up to 128 characters.`
      )
    )
  }
  return ok(items)
}

export function buildCrawlStartRequest(
  input: CrawlStartInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const validUrl = parsePublicHttpUrl(input.url, "url")
  if (!validUrl.ok) return validUrl
  const formats = parseAllowedFormats(input.formats, CRAWL_FORMATS)
  if (!formats.ok) return formats
  const country = parseOptionalCountry(input.country)
  if (!country.ok) return country
  const webhookId = parseOptionalWebhookId(input.webhookId)
  if (!webhookId.ok) return webhookId
  const maxPages = parseBoundedInt(input.maxPages, "Max pages", 1, 500)
  if (!maxPages.ok) return maxPages
  const maxDepth = parseBoundedInt(input.maxDepth, "Max depth", 0, 5)
  if (!maxDepth.ok) return maxDepth
  const maxAge = parseBoundedInt(input.maxAgeSec, "Max cache age", 0, 604_800)
  if (!maxAge.ok) return maxAge
  const include = parsePathFilters(input.includePaths, "Include paths")
  if (!include.ok) return include
  const exclude = parsePathFilters(input.excludePaths, "Exclude paths")
  if (!exclude.ok) return exclude

  const body: JsonObject = {
    url: validUrl.value,
    formats: formats.value,
    ...(maxPages.value !== undefined ? { max_pages: maxPages.value } : {}),
    ...(maxDepth.value !== undefined ? { max_depth: maxDepth.value } : {}),
    ...(include.value.length > 0 ? { include_paths: include.value } : {}),
    ...(exclude.value.length > 0 ? { exclude_paths: exclude.value } : {}),
    ...(input.allowSubdomains !== undefined
      ? { allow_subdomains: input.allowSubdomains }
      : {}),
    ...(input.ignoreQueryParameters !== undefined
      ? { ignore_query_parameters: input.ignoreQueryParameters }
      : {}),
    ...(input.onlyMainContent !== undefined
      ? { only_main_content: input.onlyMainContent }
      : {}),
    ...(country.value ? { country: country.value } : {}),
    ...(input.proxy ? { proxy: input.proxy } : {}),
    ...(maxAge.value !== undefined ? { max_age_sec: maxAge.value } : {}),
    ...(webhookId.value ? { webhook_id: webhookId.value } : {}),
  }
  return ok({ method: "POST", path: "/v1/crawl", body })
}

export function buildCrawlGetRequest(
  input: CrawlGetInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const id = parseUuid(input.crawlId, "Crawl ID")
  if (!id.ok) return id
  return buildPagedGetRequest(
    `/v1/crawls/${encodeURIComponent(id.value)}`,
    "pages",
    input
  )
}

export function buildCrawlCancelRequest(
  crawlId: string
): Result<HttpOperationRequest, GainflowNodeError> {
  const id = parseUuid(crawlId, "Crawl ID")
  if (!id.ok) return id
  return ok({
    method: "POST",
    path: `/v1/crawls/${encodeURIComponent(id.value)}/cancel`,
  })
}
