import {
  type HttpOperationRequest,
  normalizeDomainTarget,
  parseBoundedInt,
  parseDomain,
  parseDomainList,
  parseOptionalCountry,
  parseOptionalEmail,
} from "./request-validators.ts"
import {
  err,
  type GainflowNodeError,
  type JsonObject,
  ok,
  type Result,
  validationError,
} from "./result.ts"

export const BRAND_BATCH_MAX_DOMAINS = 25

export interface BrandLookupInput {
  readonly domain?: string | undefined
  readonly url?: string | undefined
  readonly email?: string | undefined
  readonly include?: readonly ("styleguide" | "kyb")[] | undefined
  readonly format?: "json" | "design_md" | undefined
  readonly country?: string | undefined
  readonly maxAgeSec?: number | undefined
  readonly refresh?: boolean | undefined
  readonly zdr?: boolean | undefined
}

export interface KybAuditInput {
  readonly domain?: string | undefined
  readonly url?: string | undefined
  readonly email?: string | undefined
  readonly includeStyleguide?: boolean | undefined
  readonly country?: string | undefined
  readonly maxAgeSec?: number | undefined
  readonly refresh?: boolean | undefined
  readonly zdr?: boolean | undefined
}

export interface BrandBatchInput {
  readonly domains: string | readonly string[]
  readonly include?: readonly ("styleguide" | "kyb")[] | undefined
  readonly country?: string | undefined
  readonly maxAgeSec?: number | undefined
  readonly refresh?: boolean | undefined
  readonly zdr?: boolean | undefined
}

function emailDomain(email: string): string {
  return email.slice(email.lastIndexOf("@") + 1)
}

function resolveBrandTarget(
  input: BrandLookupInput
): Result<
  { domain?: string; url?: string; email?: string; hostname: string },
  GainflowNodeError
> {
  const email = parseOptionalEmail(input.email)
  if (!email.ok) return email
  const hasDomainOrUrl =
    (input.domain?.trim() ?? "") !== "" || (input.url?.trim() ?? "") !== ""
  if (email.value && !hasDomainOrUrl) {
    const host = parseDomain(emailDomain(email.value))
    if (!host.ok) return host
    return ok({ email: email.value, hostname: host.value })
  }
  if (!email.value && !hasDomainOrUrl) {
    return err(validationError("Provide a domain, url or work email."))
  }
  return normalizeDomainTarget(input.domain, input.url)
}

export function buildBrandLookupRequest(
  input: BrandLookupInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const target = resolveBrandTarget(input)
  if (!target.ok) return target
  const country = parseOptionalCountry(input.country)
  if (!country.ok) return country

  const include =
    input.include && input.include.length > 0
      ? [...input.include]
      : ["styleguide"]
  const format = input.format ?? "json"

  if (format === "design_md") {
    const query: Record<string, string> = {
      include: include.join(","),
      format: "design_md",
    }
    if (country.value) query["country"] = country.value
    if (input.maxAgeSec !== undefined) {
      query["max_age_sec"] = String(Math.max(0, Math.trunc(input.maxAgeSec)))
    }
    if (input.refresh) query["refresh"] = "true"
    if (input.zdr) query["zdr"] = "true"
    return ok({
      method: "GET",
      path: `/v1/brands/${encodeURIComponent(target.value.hostname)}`,
      query,
      acceptMarkdown: true,
      designMdDomain: target.value.hostname,
    })
  }

  const body: JsonObject = {
    ...(target.value.domain ? { domain: target.value.domain } : {}),
    ...(target.value.url ? { url: target.value.url } : {}),
    ...(target.value.email ? { email: target.value.email } : {}),
    include,
    format,
    ...(country.value ? { country: country.value } : {}),
    ...(input.maxAgeSec !== undefined
      ? { max_age_sec: Math.max(0, Math.trunc(input.maxAgeSec)) }
      : {}),
    ...(input.refresh !== undefined ? { refresh: input.refresh } : {}),
    ...(input.zdr !== undefined ? { zdr: input.zdr } : {}),
  }
  return ok({ method: "POST", path: "/v1/brands/lookup", body })
}

export function buildKybAuditRequest(
  input: KybAuditInput
): Result<HttpOperationRequest, GainflowNodeError> {
  return buildBrandLookupRequest({
    domain: input.domain,
    url: input.url,
    email: input.email,
    include: input.includeStyleguide ? ["styleguide", "kyb"] : ["kyb"],
    format: "json",
    country: input.country,
    maxAgeSec: input.maxAgeSec,
    refresh: input.refresh,
    zdr: input.zdr,
  })
}

export function buildBrandBatchRequest(
  input: BrandBatchInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const raw = parseDomainList(input.domains)
  if (raw.length === 0) {
    return err(validationError("Provide at least one domain."))
  }
  if (raw.length > BRAND_BATCH_MAX_DOMAINS) {
    return err(
      validationError(
        `A batch lookup takes at most ${BRAND_BATCH_MAX_DOMAINS} domains.`
      )
    )
  }
  const domains: string[] = []
  for (const item of raw) {
    const domain = parseDomain(item)
    if (!domain.ok) return domain
    if (!domains.includes(domain.value)) domains.push(domain.value)
  }
  const country = parseOptionalCountry(input.country)
  if (!country.ok) return country
  const maxAge = parseBoundedInt(input.maxAgeSec, "Max cache age", 0, 2_592_000)
  if (!maxAge.ok) return maxAge

  const body: JsonObject = {
    domains,
    include:
      input.include && input.include.length > 0
        ? [...input.include]
        : ["styleguide"],
    ...(country.value ? { country: country.value } : {}),
    ...(maxAge.value !== undefined ? { max_age_sec: maxAge.value } : {}),
    ...(input.refresh !== undefined ? { refresh: input.refresh } : {}),
    ...(input.zdr !== undefined ? { zdr: input.zdr } : {}),
  }
  return ok({ method: "POST", path: "/v1/brands/batch", body })
}
