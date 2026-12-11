import type {
  IAllExecuteFunctions,
  IDataObject,
  IHttpRequestOptions,
} from "n8n-workflow"
import {
  ErrorCode,
  err,
  type GainflowNodeError,
  isPlainObject,
  type JsonObject,
  ok,
  parseProblemDetails,
  type Result,
} from "../domain/result.ts"

export const DEFAULT_GAINFLOW_BASE_URL = "https://api.gainflow.ai"
export const DEFAULT_TIMEOUT_MS = 35_000

export interface GainflowHttpRequest {
  readonly method: "GET" | "POST" | "DELETE"
  readonly path: string
  readonly query?: Record<string, string> | undefined
  readonly body?: JsonObject | undefined
  readonly acceptMarkdown?: boolean | undefined
  readonly timeoutMs?: number | undefined
}

export interface GainflowHttpResponse {
  readonly status: number
  readonly text?: string | undefined
  readonly json?: unknown | undefined
}

export interface GainflowHttpPort {
  request(
    req: GainflowHttpRequest
  ): Promise<Result<GainflowHttpResponse, GainflowNodeError>>
}

type HttpAuthContext = IAllExecuteFunctions

function resolveBaseUrl(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_GAINFLOW_BASE_URL
  const trimmed = raw.trim().replace(/\/+$/, "")
  return trimmed.length > 0 ? trimmed : DEFAULT_GAINFLOW_BASE_URL
}

function tryParseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

function extractHttpError(thrown: unknown): GainflowNodeError {
  if (!isPlainObject(thrown)) {
    return {
      code: ErrorCode.InternalError,
      status: 500,
      title: "Gainflow API request failed",
      detail: "Unexpected error while calling Gainflow API.",
      requestId: "",
    }
  }
  const statusCandidate =
    typeof thrown["statusCode"] === "number"
      ? thrown["statusCode"]
      : typeof thrown["httpCode"] === "string"
        ? Number.parseInt(thrown["httpCode"], 10)
        : typeof thrown["status"] === "number"
          ? thrown["status"]
          : 500
  const status = Number.isFinite(statusCandidate) ? statusCandidate : 500

  const responseObj = isPlainObject(thrown["response"])
    ? thrown["response"]
    : undefined
  const rawBody = responseObj?.["body"] ?? thrown["error"]
  const bodyObj = typeof rawBody === "string" ? tryParseJson(rawBody) : rawBody

  if (isPlainObject(bodyObj) && typeof bodyObj["code"] === "string") {
    return parseProblemDetails(bodyObj, status)
  }

  const msg = typeof thrown["message"] === "string" ? thrown["message"] : ""
  if (/timeout|timed out|ETIMEDOUT|ECONNABORTED/i.test(msg)) {
    return {
      code: ErrorCode.Timeout,
      status: 504,
      title: "Request timed out",
      detail: "Gainflow API request timed out.",
      requestId: "",
    }
  }

  return parseProblemDetails(
    bodyObj,
    status,
    status === 401 ? "Authentication failed" : "Gainflow API request failed"
  )
}

async function readCredentialBaseUrl(
  ctx: HttpAuthContext
): Promise<Result<string, GainflowNodeError>> {
  try {
    const creds = await ctx.getCredentials("gainflowApi")
    return ok(resolveBaseUrl(creds["baseUrl"]))
  } catch {
    return err({
      code: ErrorCode.Unauthorized,
      status: 401,
      title: "Missing credentials",
      detail: "Gainflow API credentials are not configured.",
      requestId: "",
    })
  }
}

function buildN8nRequestOptions(
  baseUrl: string,
  req: GainflowHttpRequest
): IHttpRequestOptions {
  const options: IHttpRequestOptions = {
    method: req.method,
    url: `${baseUrl}${req.path}`,
    headers: {
      Accept: req.acceptMarkdown
        ? "text/markdown, application/json"
        : "application/json",
    },
    json: !req.acceptMarkdown,
    timeout: req.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  }
  if (req.query && Object.keys(req.query).length > 0) {
    options.qs = req.query as IDataObject
  }
  if (req.body !== undefined) {
    options.body = req.body as IDataObject
  }
  return options
}

async function executeN8nRequest(
  ctx: HttpAuthContext,
  req: GainflowHttpRequest
): Promise<Result<GainflowHttpResponse, GainflowNodeError>> {
  const baseUrlRes = await readCredentialBaseUrl(ctx)
  if (!baseUrlRes.ok) return baseUrlRes

  const options = buildN8nRequestOptions(baseUrlRes.value, req)
  try {
    const response = await ctx.helpers.httpRequestWithAuthentication.call(
      ctx,
      "gainflowApi",
      options
    )
    if (typeof response === "string") {
      const parsed = req.acceptMarkdown ? undefined : tryParseJson(response)
      return ok({
        status: 200,
        text: response,
        ...(parsed !== undefined ? { json: parsed } : {}),
      })
    }
    return ok({ status: 200, json: response })
  } catch (thrown) {
    return err(extractHttpError(thrown))
  }
}

export function createN8nHttpPort(ctx: HttpAuthContext): GainflowHttpPort {
  return {
    request(
      req: GainflowHttpRequest
    ): Promise<Result<GainflowHttpResponse, GainflowNodeError>> {
      return executeN8nRequest(ctx, req)
    },
  }
}
