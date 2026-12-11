import {
  type GainflowNodeError,
  isPlainObject,
  type JsonObject,
  ok,
  type Result,
  toJsonObject,
} from "../domain/result.ts"
import { collectPages } from "./collect-pages.ts"
import type { GainflowHttpPort } from "./http-port.ts"
import { buildOperationRequest } from "./operation-request.ts"
import { type GainflowParamReader, strParam } from "./param-readers.ts"

function designMdAnswer(
  domain: string,
  json: unknown,
  text: string | undefined
): JsonObject {
  if (typeof text === "string") return { domain, design_md: text }
  if (isPlainObject(json) && typeof json["design_md"] === "string") {
    return { domain, design_md: json["design_md"] }
  }
  return { domain, design_md: "" }
}

export async function executeOperation(
  ctx: GainflowParamReader,
  itemIndex: number,
  port: GainflowHttpPort
): Promise<Result<JsonObject, GainflowNodeError>> {
  const resource = strParam(ctx, "resource", itemIndex)
  const operation = strParam(ctx, "operation", itemIndex)
  const built = buildOperationRequest(ctx, resource, operation, itemIndex)
  if (!built.ok) return built

  const req = built.value
  const httpReq = {
    method: req.method,
    path: req.path,
    query: req.query,
    body: req.body,
    acceptMarkdown: req.acceptMarkdown,
  }
  if (req.collectAll) {
    return collectPages(port, httpReq, req.collectAll.listKey)
  }
  const res = await port.request(httpReq)
  if (!res.ok) return res

  if (req.designMdDomain) {
    return ok(
      designMdAnswer(req.designMdDomain, res.value.json, res.value.text)
    )
  }

  const jsonObj = toJsonObject(res.value.json)
  if (jsonObj) return ok(jsonObj)
  return ok({
    data: typeof res.value.text === "string" ? res.value.text : null,
  })
}
