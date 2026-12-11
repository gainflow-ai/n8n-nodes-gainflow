import {
  buildBrandBatchRequest,
  buildBrandLookupRequest,
  buildKybAuditRequest,
  type HttpOperationRequest,
} from "../domain/requests.ts"
import { Operation } from "../domain/operation-names.ts"
import {
  err,
  type GainflowNodeError,
  type Result,
  validationError,
} from "../domain/result.ts"
import {
  boolParam,
  type GainflowParamReader,
  numParam,
  optStrParam,
  strArrayParam,
  strParam,
} from "./param-readers.ts"

function readInclude(
  ctx: GainflowParamReader,
  itemIndex: number
): ("styleguide" | "kyb")[] {
  return strArrayParam(ctx, "include", itemIndex).filter(
    (v): v is "styleguide" | "kyb" => v === "styleguide" || v === "kyb"
  )
}

function buildBatchLookup(
  ctx: GainflowParamReader,
  itemIndex: number
): Result<HttpOperationRequest, GainflowNodeError> {
  return buildBrandBatchRequest({
    domains: strParam(ctx, "domains", itemIndex),
    include: readInclude(ctx, itemIndex),
    country: optStrParam(ctx, "country", itemIndex),
    maxAgeSec: numParam(ctx, "maxAgeSec", itemIndex),
    refresh: boolParam(ctx, "refresh", itemIndex, false),
    zdr: boolParam(ctx, "zdr", itemIndex, false),
  })
}

export function buildBrandRequestFromParams(
  ctx: GainflowParamReader,
  operation: string,
  itemIndex: number
): Result<HttpOperationRequest, GainflowNodeError> {
  if (operation === Operation.BrandBatchLookup) {
    return buildBatchLookup(ctx, itemIndex)
  }
  const domain = optStrParam(ctx, "domain", itemIndex)
  const url = optStrParam(ctx, "url", itemIndex)
  const email = optStrParam(ctx, "email", itemIndex)
  const country = optStrParam(ctx, "country", itemIndex)
  const maxAgeSec = numParam(ctx, "maxAgeSec", itemIndex)
  const refresh = boolParam(ctx, "refresh", itemIndex, false)
  const zdr = boolParam(ctx, "zdr", itemIndex, false)

  if (operation === Operation.BrandLookup) {
    const formatRaw = strParam(ctx, "format", itemIndex, "json")
    return buildBrandLookupRequest({
      domain,
      url,
      email,
      include: readInclude(ctx, itemIndex),
      format: formatRaw === "design_md" ? "design_md" : "json",
      country,
      maxAgeSec,
      refresh,
      zdr,
    })
  }
  if (operation === Operation.BrandKybAudit) {
    return buildKybAuditRequest({
      domain,
      url,
      email,
      includeStyleguide: boolParam(ctx, "includeStyleguide", itemIndex, false),
      country,
      maxAgeSec,
      refresh,
      zdr,
    })
  }
  return err(validationError(`Unsupported brand operation: ${operation}`))
}
