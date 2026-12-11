import type { IDataObject, IHookFunctions } from "n8n-workflow"
import {
  ErrorCode,
  err,
  type GainflowNodeError,
  isPlainObject,
  ok,
  type Result,
} from "../domain/result.ts"
import type { GainflowHttpPort } from "./http-port.ts"

interface RemoteWebhookRecord {
  readonly id: string
  readonly url: string
  readonly enabled: boolean
  readonly events: readonly string[]
}

function sameStringSet(a: readonly string[], b: readonly string[]): boolean {
  const sortedA = [...new Set(a)].sort()
  const sortedB = [...new Set(b)].sort()
  if (sortedA.length !== sortedB.length) return false
  return sortedA.every((val, idx) => val === sortedB[idx])
}

function parseWebhookRecord(raw: unknown): RemoteWebhookRecord | null {
  if (!isPlainObject(raw)) return null
  const id = raw["id"]
  const url = raw["url"]
  const enabled = raw["enabled"]
  const eventsRaw = raw["events"]
  if (
    typeof id !== "string" ||
    typeof url !== "string" ||
    typeof enabled !== "boolean" ||
    !Array.isArray(eventsRaw)
  ) {
    return null
  }
  const events = eventsRaw.filter((e): e is string => typeof e === "string")
  return { id, url, enabled, events }
}

function clearWebhookStaticData(staticData: IDataObject): void {
  delete staticData["webhookId"]
  delete staticData["webhookSecret"]
}

export async function hasGainflowCredentials(
  ctx: Pick<IHookFunctions, "getCredentials">
): Promise<boolean> {
  try {
    const creds = await ctx.getCredentials("gainflowApi")
    const apiKey =
      typeof creds["apiKey"] === "string" ? creds["apiKey"].trim() : ""
    return apiKey.length > 0
  } catch {
    return false
  }
}

async function findRemoteWebhook(
  port: GainflowHttpPort,
  webhookId: string
): Promise<Result<RemoteWebhookRecord | null, GainflowNodeError>> {
  let cursor: string | undefined
  for (let page = 0; page < 100; page++) {
    const query: Record<string, string> = { limit: "100" }
    if (cursor) query["cursor"] = cursor
    const res = await port.request({
      method: "GET",
      path: "/v1/webhooks",
      query,
    })
    if (!res.ok) return res
    const body = res.value.json
    if (!isPlainObject(body) || !Array.isArray(body["data"])) {
      return ok(null)
    }
    for (const item of body["data"]) {
      const parsed = parseWebhookRecord(item)
      if (parsed && parsed.id === webhookId) {
        return ok(parsed)
      }
    }
    const hasMore = body["has_more"] === true
    const nextCursor =
      typeof body["next_cursor"] === "string" ? body["next_cursor"] : undefined
    if (!hasMore || !nextCursor) break
    cursor = nextCursor
  }
  return ok(null)
}

export async function checkGainflowWebhookExists(input: {
  readonly port: GainflowHttpPort
  readonly staticData: IDataObject
  readonly webhookUrl: string | undefined
  readonly configuredEvents: readonly string[]
}): Promise<Result<boolean, GainflowNodeError>> {
  const webhookId =
    typeof input.staticData["webhookId"] === "string"
      ? input.staticData["webhookId"]
      : ""
  if (webhookId.length === 0 || !input.webhookUrl) {
    return ok(false)
  }

  const found = await findRemoteWebhook(input.port, webhookId)
  if (!found.ok) return found
  if (!found.value) {
    clearWebhookStaticData(input.staticData)
    return ok(false)
  }

  const remote = found.value
  const matches =
    remote.enabled === true &&
    remote.url === input.webhookUrl &&
    sameStringSet(remote.events, input.configuredEvents)

  if (!matches) {
    const del = await input.port.request({
      method: "DELETE",
      path: `/v1/webhooks/${encodeURIComponent(webhookId)}`,
    })
    if (!del.ok && del.error.status !== 404) return del
    clearWebhookStaticData(input.staticData)
    return ok(false)
  }

  return ok(true)
}

export async function createGainflowWebhook(input: {
  readonly port: GainflowHttpPort
  readonly staticData: IDataObject
  readonly webhookUrl: string
  readonly events: readonly string[]
}): Promise<Result<true, GainflowNodeError>> {
  const res = await input.port.request({
    method: "POST",
    path: "/v1/webhooks",
    body: {
      url: input.webhookUrl,
      events: [...input.events],
    },
  })
  if (!res.ok) return res
  const body = res.value.json
  if (!isPlainObject(body) || typeof body["id"] !== "string") {
    return err({
      code: ErrorCode.UpstreamFailed,
      status: 502,
      title: "Invalid webhook registration response",
      detail: "Gainflow API did not return a webhook id.",
      requestId: "",
    })
  }
  input.staticData["webhookId"] = body["id"]
  if (typeof body["secret"] === "string" && body["secret"].length > 0) {
    input.staticData["webhookSecret"] = body["secret"]
  }
  return ok(true)
}

export async function deleteGainflowWebhook(input: {
  readonly port: GainflowHttpPort
  readonly staticData: IDataObject
}): Promise<Result<true, GainflowNodeError>> {
  const webhookId =
    typeof input.staticData["webhookId"] === "string"
      ? input.staticData["webhookId"]
      : ""
  if (webhookId.length > 0) {
    const del = await input.port.request({
      method: "DELETE",
      path: `/v1/webhooks/${encodeURIComponent(webhookId)}`,
    })
    if (!del.ok && del.error.status !== 404) return del
  }
  clearWebhookStaticData(input.staticData)
  return ok(true)
}
