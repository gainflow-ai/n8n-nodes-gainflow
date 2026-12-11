import {
  type HttpOperationRequest,
  parseOptionalCountry,
  parsePublicHttpUrl,
} from "./request-validators.ts"
import {
  err,
  type GainflowNodeError,
  type JsonObject,
  ok,
  type Result,
  validationError,
} from "./result.ts"

export const MAP_MAX_URLS = 5_000

export interface MapSiteInput {
  readonly url: string
  readonly search?: string | undefined
  readonly limit?: number | undefined
  readonly includeSubdomains?: boolean | undefined
  readonly country?: string | undefined
}

export function buildMapSiteRequest(
  input: MapSiteInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const validUrl = parsePublicHttpUrl(input.url, "url")
  if (!validUrl.ok) return validUrl
  const country = parseOptionalCountry(input.country)
  if (!country.ok) return country

  const search = input.search?.trim() ?? ""
  if (search.length > 200) {
    return err(validationError("Search must be at most 200 characters."))
  }
  const limit = input.limit
  if (
    limit !== undefined &&
    (!Number.isInteger(limit) || limit < 1 || limit > MAP_MAX_URLS)
  ) {
    return err(
      validationError(`Limit must be an integer between 1 and ${MAP_MAX_URLS}.`)
    )
  }

  const body: JsonObject = {
    url: validUrl.value,
    ...(search.length > 0 ? { search } : {}),
    ...(limit !== undefined ? { limit } : {}),
    ...(input.includeSubdomains !== undefined
      ? { include_subdomains: input.includeSubdomains }
      : {}),
    ...(country.value ? { country: country.value } : {}),
  }
  return ok({ method: "POST", path: "/v1/map", body })
}
