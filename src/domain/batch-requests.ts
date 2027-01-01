import {
  type ChangeTrackingInput,
  parseChangeTracking,
} from "./change-tracking.ts"
import { buildPagedGetRequest, type PageInput } from "./paged-get-request.ts"
import {
  type HttpOperationRequest,
  parseAllowedFormats,
  parseBoundedInt,
  parseLineList,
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

export const BATCH_MAX_URLS = 10_000
export const BATCH_FORMATS = ["markdown", "html", "raw_html", "links"] as const

export interface BatchCreateInput extends ChangeTrackingInput {
  readonly urls: string | readonly string[]
  readonly formats?: readonly string[] | undefined
  readonly onlyMainContent?: boolean | undefined
  readonly country?: string | undefined
  readonly proxy?: ProxyMode | undefined
  readonly maxAgeSec?: number | undefined
  readonly zdr?: boolean | undefined
  readonly webhookId?: string | undefined
}

export interface BatchGetInput extends PageInput {
  readonly batchId: string
}

function parseUrls(
  raw: string | readonly string[]
): Result<string[], GainflowNodeError> {
  const items = parseLineList(raw)
  if (items.length === 0) {
    return err(validationError("Provide at least one URL."))
  }
  if (items.length > BATCH_MAX_URLS) {
    return err(validationError(`A batch takes at most ${BATCH_MAX_URLS} URLs.`))
  }
  const urls: string[] = []
  for (const item of items) {
    const valid = parsePublicHttpUrl(item, "url")
    if (!valid.ok) return valid
    urls.push(valid.value)
  }
  return ok(urls)
}

export function buildBatchCreateRequest(
  input: BatchCreateInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const urls = parseUrls(input.urls)
  if (!urls.ok) return urls
  const formats = parseAllowedFormats(input.formats, BATCH_FORMATS)
  if (!formats.ok) return formats
  const country = parseOptionalCountry(input.country)
  if (!country.ok) return country
  const webhookId = parseOptionalWebhookId(input.webhookId)
  if (!webhookId.ok) return webhookId
  const maxAge = parseBoundedInt(input.maxAgeSec, "Max cache age", 0, 604_800)
  if (!maxAge.ok) return maxAge
  const changeTracking = parseChangeTracking(input)
  if (!changeTracking.ok) return changeTracking

  const body: JsonObject = {
    urls: urls.value,
    formats: formats.value,
    ...(input.onlyMainContent !== undefined
      ? { only_main_content: input.onlyMainContent }
      : {}),
    ...(country.value ? { country: country.value } : {}),
    ...(input.proxy ? { proxy: input.proxy } : {}),
    ...(maxAge.value !== undefined ? { max_age_sec: maxAge.value } : {}),
    ...(input.zdr !== undefined ? { zdr: input.zdr } : {}),
    ...changeTracking.value,
    ...(webhookId.value ? { webhook_id: webhookId.value } : {}),
  }
  return ok({ method: "POST", path: "/v1/batches", body })
}

export function buildBatchGetRequest(
  input: BatchGetInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const id = parseUuid(input.batchId, "Batch ID")
  if (!id.ok) return id
  return buildPagedGetRequest(
    `/v1/batches/${encodeURIComponent(id.value)}`,
    "items",
    input
  )
}

export function buildBatchCancelRequest(
  batchId: string
): Result<HttpOperationRequest, GainflowNodeError> {
  const id = parseUuid(batchId, "Batch ID")
  if (!id.ok) return id
  return ok({
    method: "POST",
    path: `/v1/batches/${encodeURIComponent(id.value)}/cancel`,
  })
}
