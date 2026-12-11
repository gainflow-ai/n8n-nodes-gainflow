import {
  type HttpOperationRequest,
  LANGUAGE_RE,
  parseDomainList,
  parseOptionalCountry,
  parsePublicHttpUrl,
  UUID_RE,
} from "./request-validators.ts"
import {
  err,
  type GainflowNodeError,
  type JsonObject,
  ok,
  type Result,
  validationError,
} from "./result.ts"

export { buildAccountBalanceRequest } from "./account-requests.ts"
export {
  type BatchCreateInput,
  type BatchGetInput,
  buildBatchCancelRequest,
  buildBatchCreateRequest,
  buildBatchGetRequest,
} from "./batch-requests.ts"
export {
  type BrandBatchInput,
  type BrandLookupInput,
  buildBrandBatchRequest,
  buildBrandLookupRequest,
  buildKybAuditRequest,
  type KybAuditInput,
} from "./brand-requests.ts"
export {
  buildCrawlCancelRequest,
  buildCrawlGetRequest,
  buildCrawlStartRequest,
  type CrawlGetInput,
  type CrawlStartInput,
} from "./crawl-requests.ts"
export { buildMapSiteRequest, type MapSiteInput } from "./map-requests.ts"
export {
  buildMonitorDeleteRequest,
  buildMonitorEventsRequest,
  buildMonitorGetRequest,
  buildMonitorListRequest,
  buildMonitorRunRequest,
  type MonitorEventsInput,
  type MonitorIdInput,
} from "./monitor-requests.ts"
export type { PageInput } from "./paged-get-request.ts"
export type { HttpOperationRequest } from "./request-validators.ts"
export {
  buildScrapeUrlRequest,
  type ScrapeParsePair,
  type ScrapeUrlInput,
} from "./scrape-requests.ts"

export interface WebSearchInput {
  readonly query: string
  readonly limit?: number | undefined
  readonly country?: string | undefined
  readonly language?: string | undefined
  readonly category?: "news" | "research" | "developer" | "pdf" | undefined
  readonly freshness?: "day" | "week" | "month" | "year" | undefined
  readonly includeDomains?: string | readonly string[] | undefined
  readonly excludeDomains?: string | readonly string[] | undefined
  readonly maxSnippetChars?: number | undefined
  readonly scrapeResults?: boolean | undefined
  readonly zdr?: boolean | undefined
}

export interface MonitorCreateInput {
  readonly url: string
  readonly name?: string | undefined
  readonly intervalSec?: number | undefined
  readonly diffMode?: "text" | "json" | "semantic" | undefined
  readonly renderJs?: boolean | undefined
  readonly proxy?: "auto" | "basic" | "stealth" | undefined
  readonly prompt?: string | undefined
  readonly when?:
    | "any_change"
    | "number_up"
    | "number_down"
    | "appears"
    | "disappears"
    | undefined
  readonly alertStyle?: "short" | "before_after" | "every_field" | undefined
  readonly country?: string | undefined
  readonly webhookId?: string | undefined
}

export function buildWebSearchRequest(
  input: WebSearchInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const query = input.query.trim()
  if (query.length === 0) {
    return err(validationError("Search query is required."))
  }
  const country = parseOptionalCountry(input.country)
  if (!country.ok) return country

  const language = input.language?.trim().toLowerCase() ?? ""
  if (language.length > 0 && !LANGUAGE_RE.test(language)) {
    return err(
      validationError(
        "Language must be a 2-letter lowercase ISO code (e.g. en)."
      )
    )
  }

  const includeDomains = parseDomainList(input.includeDomains).slice(0, 20)
  const excludeDomains = parseDomainList(input.excludeDomains).slice(0, 20)

  const body: JsonObject = {
    query,
    ...(input.limit !== undefined ? { limit: Math.trunc(input.limit) } : {}),
    ...(country.value ? { country: country.value } : {}),
    ...(language.length > 0 ? { language } : {}),
    ...(input.category ? { category: input.category } : {}),
    ...(input.freshness ? { freshness: input.freshness } : {}),
    ...(includeDomains.length > 0 ? { include_domains: includeDomains } : {}),
    ...(excludeDomains.length > 0 ? { exclude_domains: excludeDomains } : {}),
    ...(input.maxSnippetChars !== undefined && input.maxSnippetChars > 0
      ? { max_snippet_chars: Math.trunc(input.maxSnippetChars) }
      : {}),
    ...(input.scrapeResults
      ? { scrape_options: { formats: ["markdown"], only_main_content: true } }
      : {}),
    ...(input.zdr !== undefined ? { zdr: input.zdr } : {}),
  }
  return ok({ method: "POST", path: "/v1/search", body })
}

export function buildMonitorCreateRequest(
  input: MonitorCreateInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const validUrl = parsePublicHttpUrl(input.url, "url")
  if (!validUrl.ok) return validUrl
  const country = parseOptionalCountry(input.country)
  if (!country.ok) return country

  const intervalSec = input.intervalSec ?? 3_600
  if (
    !Number.isInteger(intervalSec) ||
    intervalSec < 300 ||
    intervalSec > 604_800
  ) {
    return err(
      validationError(
        "Monitor interval must be an integer between 300 and 604800 seconds."
      )
    )
  }

  const diffMode = input.diffMode ?? "text"
  const prompt = input.prompt?.trim() ?? ""
  if (diffMode === "semantic" && prompt.length === 0) {
    return err(
      validationError("Prompt is required when diff mode is 'semantic'.")
    )
  }

  const webhookId = input.webhookId?.trim() ?? ""
  if (webhookId.length > 0 && !UUID_RE.test(webhookId)) {
    return err(validationError("Webhook ID must be a valid UUID."))
  }

  const name = input.name?.trim() ?? ""
  const body: JsonObject = {
    url: validUrl.value,
    ...(name.length > 0 ? { name } : {}),
    interval_sec: intervalSec,
    diff_mode: diffMode,
    ...(input.renderJs !== undefined ? { render_js: input.renderJs } : {}),
    ...(input.proxy ? { proxy: input.proxy } : {}),
    ...(prompt.length > 0 ? { prompt } : {}),
    ...(input.when ? { when: input.when } : {}),
    ...(input.alertStyle ? { alert_message: { style: input.alertStyle } } : {}),
    ...(country.value ? { country: country.value } : {}),
    ...(webhookId.length > 0 ? { webhook_id: webhookId } : {}),
  }
  return ok({ method: "POST", path: "/v1/monitors", body })
}
