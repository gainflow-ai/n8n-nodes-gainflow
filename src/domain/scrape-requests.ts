import {
  type ChangeTrackingInput,
  parseChangeTracking,
} from "./change-tracking.ts"
import {
  type HttpOperationRequest,
  parseOptionalCountry,
  parsePublicHttpUrl,
} from "./request-validators.ts"
import {
  err,
  type GainflowNodeError,
  isPlainObject,
  type JsonObject,
  ok,
  type Result,
  toJsonObject,
  validationError,
} from "./result.ts"

export interface ScrapeParsePair {
  readonly key: string
  readonly selector: string
}

export interface ScrapeUrlInput extends ChangeTrackingInput {
  readonly url: string
  readonly formats?: readonly string[] | undefined
  readonly onlyMainContent?: boolean | undefined
  readonly maxTokens?: number | undefined
  readonly parse?: readonly ScrapeParsePair[] | undefined
  readonly extractPrompt?: string | undefined
  readonly extractSchemaJson?: string | undefined
  readonly ocr?: "auto" | "enhanced" | "force" | "off" | undefined
  readonly proxy?: "auto" | "basic" | "stealth" | undefined
  readonly country?: string | undefined
  readonly maxAgeSec?: number | undefined
  readonly renderJs?: boolean | undefined
  readonly zdr?: boolean | undefined
}

function parseScrapeExtract(
  promptRaw: string | undefined,
  schemaRaw: string | undefined
): Result<JsonObject | undefined, GainflowNodeError> {
  const prompt = promptRaw?.trim() ?? ""
  const schemaText = schemaRaw?.trim() ?? ""
  let parsedSchema: JsonObject | undefined
  if (schemaText.length > 0) {
    let rawJson: unknown
    try {
      rawJson = JSON.parse(schemaText) as unknown
    } catch {
      return err(validationError("Extract Schema JSON must be valid JSON."))
    }
    if (!isPlainObject(rawJson)) {
      return err(validationError("Extract Schema JSON must be a JSON object."))
    }
    parsedSchema = toJsonObject(rawJson) ?? {}
  }
  if (prompt.length === 0 && parsedSchema === undefined) {
    return ok(undefined)
  }
  return ok({
    ...(prompt.length > 0 ? { prompt } : {}),
    ...(parsedSchema !== undefined ? { schema: parsedSchema } : {}),
  })
}

export function buildScrapeUrlRequest(
  input: ScrapeUrlInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const validUrl = parsePublicHttpUrl(input.url, "url")
  if (!validUrl.ok) return validUrl
  const country = parseOptionalCountry(input.country)
  if (!country.ok) return country
  const extract = parseScrapeExtract(
    input.extractPrompt,
    input.extractSchemaJson
  )
  if (!extract.ok) return extract
  const changeTracking = parseChangeTracking(input)
  if (!changeTracking.ok) return changeTracking

  const parseMap: JsonObject = {}
  for (const pair of input.parse ?? []) {
    const key = pair.key.trim()
    const selector = pair.selector.trim()
    if (key.length > 0 && selector.length > 0) {
      parseMap[key] = selector
    }
  }

  const formats =
    input.formats && input.formats.length > 0
      ? [...input.formats]
      : ["markdown"]

  const body: JsonObject = {
    url: validUrl.value,
    formats,
    ...(input.onlyMainContent !== undefined
      ? { only_main_content: input.onlyMainContent }
      : {}),
    ...(input.maxTokens !== undefined && input.maxTokens > 0
      ? { max_tokens: Math.trunc(input.maxTokens) }
      : {}),
    ...(Object.keys(parseMap).length > 0 ? { parse: parseMap } : {}),
    ...(extract.value ? { extract: extract.value } : {}),
    ...(input.ocr ? { ocr: input.ocr } : {}),
    ...(input.proxy ? { proxy: input.proxy } : {}),
    ...(country.value ? { country: country.value } : {}),
    ...(input.maxAgeSec !== undefined
      ? { max_age_sec: Math.max(0, Math.trunc(input.maxAgeSec)) }
      : {}),
    ...(input.renderJs !== undefined ? { render_js: input.renderJs } : {}),
    ...(input.zdr !== undefined ? { zdr: input.zdr } : {}),
    ...changeTracking.value,
  }
  return ok({ method: "POST", path: "/v1/scrape", body })
}
