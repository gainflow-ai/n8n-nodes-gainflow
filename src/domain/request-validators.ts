import {
  err,
  type GainflowNodeError,
  type JsonObject,
  ok,
  type Result,
  validationError,
} from "./result.ts"

export interface HttpOperationRequest {
  readonly method: "GET" | "POST" | "DELETE"
  readonly path: string
  readonly query?: Record<string, string> | undefined
  readonly body?: JsonObject | undefined
  readonly acceptMarkdown?: boolean | undefined
  readonly designMdDomain?: string | undefined
  /** Follow `next_cursor` and merge every page of `listKey` into one answer. */
  readonly collectAll?: { readonly listKey: string } | undefined
}

export type ProxyMode = "auto" | "basic" | "stealth"

const DOMAIN_RE = /^[a-z0-9.-]+\.[a-z]{2,}$/i
const COUNTRY_RE = /^[A-Z]{2}$/
export const LANGUAGE_RE = /^[a-z]{2}$/
// Gainflow ids are UUIDv7, so every version digit 1-8 is accepted.
export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function parseOptionalCountry(
  raw: string | undefined
): Result<string | undefined, GainflowNodeError> {
  if (!raw || raw.trim().length === 0) return ok(undefined)
  const normalized = raw.trim().toUpperCase()
  if (!COUNTRY_RE.test(normalized)) {
    return err(
      validationError("Country must be an ISO-3166-1 alpha-2 code (e.g. US).")
    )
  }
  return ok(normalized)
}

export function parsePublicHttpUrl(
  raw: string,
  fieldName = "url"
): Result<string, GainflowNodeError> {
  const trimmed = raw.trim()
  if (trimmed.length === 0) {
    return err(validationError(`${fieldName} is required.`))
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return err(validationError(`${fieldName} must use http:// or https://.`))
    }
    return ok(parsed.toString())
  } catch {
    return err(validationError(`${fieldName} must be a valid URL.`))
  }
}

export function parseDomain(raw: string): Result<string, GainflowNodeError> {
  const cleanDomain = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/^www\./, "")
  if (!DOMAIN_RE.test(cleanDomain)) {
    return err(validationError("Domain must be a valid public hostname."))
  }
  return ok(cleanDomain)
}

export function parseOptionalEmail(
  raw: string | undefined
): Result<string | undefined, GainflowNodeError> {
  const email = raw?.trim() ?? ""
  if (email.length === 0) return ok(undefined)
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return err(validationError("Email must be a valid work email address."))
  }
  return ok(email)
}

export function parseUuid(
  raw: string | undefined,
  fieldName: string
): Result<string, GainflowNodeError> {
  const value = raw?.trim() ?? ""
  if (value.length === 0) {
    return err(validationError(`${fieldName} is required.`))
  }
  if (!UUID_RE.test(value)) {
    return err(validationError(`${fieldName} must be a valid UUID.`))
  }
  return ok(value)
}

export function parseOptionalWebhookId(
  raw: string | undefined
): Result<string | undefined, GainflowNodeError> {
  if (!raw || raw.trim().length === 0) return ok(undefined)
  const id = parseUuid(raw, "Webhook ID")
  return id.ok ? ok(id.value) : id
}

export function normalizeDomainTarget(
  domainRaw: string | undefined,
  urlRaw: string | undefined
): Result<
  { domain?: string; url?: string; hostname: string },
  GainflowNodeError
> {
  const domain = domainRaw?.trim() ?? ""
  const url = urlRaw?.trim() ?? ""
  if (domain.length === 0 && url.length === 0) {
    return err(validationError("Provide either domain or url."))
  }
  if (url.length > 0) {
    const validUrl = parsePublicHttpUrl(url, "url")
    if (!validUrl.ok) return validUrl
    const hostname = new URL(validUrl.value).hostname
      .toLowerCase()
      .replace(/^www\./, "")
    return ok({
      url: validUrl.value,
      ...(domain.length > 0 ? { domain: domain.toLowerCase() } : {}),
      hostname,
    })
  }
  const cleanDomain = parseDomain(domain)
  if (!cleanDomain.ok) return cleanDomain
  return ok({ domain: cleanDomain.value, hostname: cleanDomain.value })
}

export function parseDomainList(
  raw: string | readonly string[] | undefined
): string[] {
  if (!raw) return []
  const items = typeof raw === "string" ? raw.split(/[,\n]/) : raw
  return items.map((s: string) => s.trim()).filter((s: string) => s.length > 0)
}

export function parseAllowedFormats<T extends string>(
  raw: readonly string[] | undefined,
  allowed: readonly T[]
): Result<T[], GainflowNodeError> {
  if (!raw || raw.length === 0) return ok([allowed[0] as T])
  const out: T[] = []
  for (const value of raw) {
    const match = allowed.find((item) => item === value)
    if (match === undefined) {
      return err(
        validationError(`Format must be one of: ${allowed.join(", ")}.`)
      )
    }
    if (!out.includes(match)) out.push(match)
  }
  return ok(out)
}

export function parseBoundedInt(
  raw: number | undefined,
  fieldName: string,
  min: number,
  max: number
): Result<number | undefined, GainflowNodeError> {
  if (raw === undefined) return ok(undefined)
  if (!Number.isInteger(raw) || raw < min || raw > max) {
    return err(
      validationError(
        `${fieldName} must be an integer between ${min} and ${max}.`
      )
    )
  }
  return ok(raw)
}

/** One entry per line (URLs may contain commas, so commas do not split). */
export function parseLineList(
  raw: string | readonly string[] | undefined
): string[] {
  if (!raw) return []
  const items = typeof raw === "string" ? raw.split(/\r?\n/) : raw
  return items.map((s: string) => s.trim()).filter((s: string) => s.length > 0)
}
