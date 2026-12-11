import { buildPagedGetRequest, type PageInput } from "./paged-get-request.ts"
import { type HttpOperationRequest, parseUuid } from "./request-validators.ts"
import { type GainflowNodeError, ok, type Result } from "./result.ts"

export interface MonitorIdInput {
  readonly monitorId: string
}

export interface MonitorEventsInput extends MonitorIdInput, PageInput {}

function monitorPath(
  monitorId: string,
  suffix = ""
): Result<string, GainflowNodeError> {
  const id = parseUuid(monitorId, "Monitor ID")
  if (!id.ok) return id
  return ok(`/v1/monitors/${encodeURIComponent(id.value)}${suffix}`)
}

export function buildMonitorGetRequest(
  input: MonitorIdInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const path = monitorPath(input.monitorId)
  if (!path.ok) return path
  return ok({ method: "GET", path: path.value })
}

export function buildMonitorDeleteRequest(
  input: MonitorIdInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const path = monitorPath(input.monitorId)
  if (!path.ok) return path
  return ok({ method: "DELETE", path: path.value })
}

export function buildMonitorRunRequest(
  input: MonitorIdInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const path = monitorPath(input.monitorId, "/run")
  if (!path.ok) return path
  return ok({ method: "POST", path: path.value })
}

export function buildMonitorListRequest(
  input: PageInput
): Result<HttpOperationRequest, GainflowNodeError> {
  return buildPagedGetRequest("/v1/monitors", "data", input)
}

export function buildMonitorEventsRequest(
  input: MonitorEventsInput
): Result<HttpOperationRequest, GainflowNodeError> {
  const path = monitorPath(input.monitorId, "/events")
  if (!path.ok) return path
  return buildPagedGetRequest(path.value, "data", input)
}
