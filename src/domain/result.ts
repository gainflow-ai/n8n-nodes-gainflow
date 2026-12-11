export type JsonPrimitive = string | number | boolean | null

export type JsonValue =
  JsonPrimitive | JsonValue[] | { [key: string]: JsonValue }

export type JsonObject = { [key: string]: JsonValue }

export const ErrorCode = {
  ValidationError: "VALIDATION_ERROR",
  Unauthorized: "UNAUTHORIZED",
  InsufficientCredits: "INSUFFICIENT_CREDITS",
  Forbidden: "FORBIDDEN",
  FreeStealthLimitReached: "FREE_STEALTH_LIMIT_REACHED",
  SiteNotSupported: "SITE_NOT_SUPPORTED",
  NotFound: "NOT_FOUND",
  Conflict: "CONFLICT",
  RateLimited: "RATE_LIMITED",
  UpstreamFailed: "UPSTREAM_FAILED",
  Timeout: "TIMEOUT",
  InternalError: "INTERNAL_ERROR",
} as const

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode]

export interface GainflowNodeError {
  readonly code: string
  readonly status: number
  readonly title: string
  readonly detail: string
  readonly requestId: string
  readonly retryAfterSec?: number | undefined
}

export type Result<T, E = GainflowNodeError> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E }

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value }
}

export function err<E>(error: E): Result<never, E> {
  return { ok: false, error }
}

export function validationError(detail: string): GainflowNodeError {
  return {
    code: ErrorCode.ValidationError,
    status: 400,
    title: "Invalid input",
    detail,
    requestId: "",
  }
}

export function isPlainObject(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function toJsonValue(value: unknown): JsonValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value
  }
  if (Array.isArray(value)) {
    return value.map(toJsonValue)
  }
  if (isPlainObject(value)) {
    const out: JsonObject = {}
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = toJsonValue(v)
      }
    }
    return out
  }
  return String(value)
}

export function toJsonObject(value: unknown): JsonObject | null {
  if (!isPlainObject(value)) return null
  const out: JsonObject = {}
  for (const [k, v] of Object.entries(value)) {
    if (v !== undefined) {
      out[k] = toJsonValue(v)
    }
  }
  return out
}

function statusToDefaultCode(status: number): ErrorCodeValue {
  if (status === 400) return ErrorCode.ValidationError
  if (status === 401) return ErrorCode.Unauthorized
  if (status === 402) return ErrorCode.InsufficientCredits
  if (status === 403) return ErrorCode.Forbidden
  if (status === 404) return ErrorCode.NotFound
  if (status === 409) return ErrorCode.Conflict
  if (status === 429) return ErrorCode.RateLimited
  if (status === 408 || status === 504) return ErrorCode.Timeout
  if (status === 502) return ErrorCode.UpstreamFailed
  return ErrorCode.InternalError
}

export function parseProblemDetails(
  raw: unknown,
  fallbackStatus: number,
  fallbackTitle = "Gainflow API request failed"
): GainflowNodeError {
  const obj = isPlainObject(raw) ? raw : {}
  const status =
    typeof obj["status"] === "number" ? obj["status"] : fallbackStatus
  const code =
    typeof obj["code"] === "string" && obj["code"].length > 0
      ? obj["code"]
      : statusToDefaultCode(status)
  const title =
    typeof obj["title"] === "string" && obj["title"].length > 0
      ? obj["title"]
      : fallbackTitle
  const detail =
    typeof obj["detail"] === "string" && obj["detail"].length > 0
      ? obj["detail"]
      : title
  const requestId =
    typeof obj["request_id"] === "string" ? obj["request_id"] : ""
  const retryAfterSec =
    typeof obj["retry_after_sec"] === "number"
      ? obj["retry_after_sec"]
      : undefined

  return {
    code,
    status,
    title,
    detail,
    requestId,
    ...(retryAfterSec !== undefined ? { retryAfterSec } : {}),
  }
}
