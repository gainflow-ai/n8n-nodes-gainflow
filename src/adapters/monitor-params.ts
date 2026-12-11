import { Operation } from "../domain/operation-names.ts"
import {
  buildMonitorCreateRequest,
  buildMonitorDeleteRequest,
  buildMonitorEventsRequest,
  buildMonitorGetRequest,
  buildMonitorListRequest,
  buildMonitorRunRequest,
  type HttpOperationRequest,
} from "../domain/requests.ts"
import {
  err,
  type GainflowNodeError,
  type Result,
  validationError,
} from "../domain/result.ts"
import {
  MONITOR_ALERT_STYLES,
  MONITOR_DIFF_MODES,
  MONITOR_WHEN,
  PROXY_MODES,
} from "./option-values.ts"
import {
  boolParam,
  enumParam,
  type GainflowParamReader,
  numParam,
  optStrParam,
  pageParams,
  strParam,
} from "./param-readers.ts"

type Built = Result<HttpOperationRequest, GainflowNodeError>

function buildMonitorCreateFromParams(
  ctx: GainflowParamReader,
  itemIndex: number
): Built {
  return buildMonitorCreateRequest({
    url: strParam(ctx, "url", itemIndex),
    name: optStrParam(ctx, "name", itemIndex),
    intervalSec: numParam(ctx, "intervalSec", itemIndex),
    diffMode:
      enumParam(ctx, "diffMode", itemIndex, MONITOR_DIFF_MODES) ?? "text",
    renderJs: boolParam(ctx, "renderJs", itemIndex, false),
    proxy: enumParam(ctx, "proxy", itemIndex, PROXY_MODES) ?? "auto",
    prompt: optStrParam(ctx, "prompt", itemIndex),
    when: enumParam(ctx, "when", itemIndex, MONITOR_WHEN) ?? "any_change",
    alertStyle: enumParam(ctx, "alertStyle", itemIndex, MONITOR_ALERT_STYLES),
    country: optStrParam(ctx, "country", itemIndex),
    webhookId: optStrParam(ctx, "webhookId", itemIndex),
  })
}

export function buildMonitorRequestFromParams(
  ctx: GainflowParamReader,
  operation: string,
  itemIndex: number
): Built {
  if (operation === Operation.MonitorCreate) {
    return buildMonitorCreateFromParams(ctx, itemIndex)
  }
  if (operation === Operation.MonitorGetMany) {
    return buildMonitorListRequest(pageParams(ctx, itemIndex))
  }
  const monitorId = strParam(ctx, "monitorId", itemIndex)
  if (operation === Operation.MonitorGet) {
    return buildMonitorGetRequest({ monitorId })
  }
  if (operation === Operation.MonitorDelete) {
    return buildMonitorDeleteRequest({ monitorId })
  }
  if (operation === Operation.MonitorRun) {
    return buildMonitorRunRequest({ monitorId })
  }
  if (operation === Operation.MonitorGetEvents) {
    return buildMonitorEventsRequest({
      monitorId,
      ...pageParams(ctx, itemIndex),
    })
  }
  return err(validationError(`Unsupported monitor operation: ${operation}`))
}
