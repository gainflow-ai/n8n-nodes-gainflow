import { Operation } from "../domain/operation-names.ts"
import {
  buildAccountBalanceRequest,
  buildBatchCancelRequest,
  buildBatchCreateRequest,
  buildBatchGetRequest,
  buildCrawlCancelRequest,
  buildCrawlGetRequest,
  buildCrawlStartRequest,
  buildMapSiteRequest,
  type HttpOperationRequest,
} from "../domain/requests.ts"
import {
  err,
  type GainflowNodeError,
  type Result,
  validationError,
} from "../domain/result.ts"
import { PROXY_MODES } from "./option-values.ts"
import {
  boolParam,
  enumParam,
  type GainflowParamReader,
  numParam,
  optStrParam,
  pageParams,
  strArrayParam,
  strParam,
} from "./param-readers.ts"

type Built = Result<HttpOperationRequest, GainflowNodeError>

export function buildMapRequestFromParams(
  ctx: GainflowParamReader,
  itemIndex: number
): Built {
  return buildMapSiteRequest({
    url: strParam(ctx, "url", itemIndex),
    search: optStrParam(ctx, "search", itemIndex),
    limit: numParam(ctx, "maxUrls", itemIndex),
    includeSubdomains: boolParam(ctx, "includeSubdomains", itemIndex, false),
    country: optStrParam(ctx, "country", itemIndex),
  })
}

export function buildCrawlRequestFromParams(
  ctx: GainflowParamReader,
  operation: string,
  itemIndex: number
): Built {
  if (operation === Operation.CrawlGet) {
    return buildCrawlGetRequest({
      crawlId: strParam(ctx, "crawlId", itemIndex),
      ...pageParams(ctx, itemIndex),
    })
  }
  if (operation === Operation.CrawlCancel) {
    return buildCrawlCancelRequest(strParam(ctx, "crawlId", itemIndex))
  }
  if (operation !== Operation.CrawlStart) {
    return err(validationError(`Unsupported crawl operation: ${operation}`))
  }
  return buildCrawlStartRequest({
    url: strParam(ctx, "url", itemIndex),
    maxPages: numParam(ctx, "maxPages", itemIndex),
    maxDepth: numParam(ctx, "maxDepth", itemIndex),
    includePaths: optStrParam(ctx, "includePaths", itemIndex),
    excludePaths: optStrParam(ctx, "excludePaths", itemIndex),
    allowSubdomains: boolParam(ctx, "allowSubdomains", itemIndex, false),
    ignoreQueryParameters: boolParam(
      ctx,
      "ignoreQueryParameters",
      itemIndex,
      false
    ),
    formats: strArrayParam(ctx, "formats", itemIndex),
    onlyMainContent: boolParam(ctx, "onlyMainContent", itemIndex, true),
    country: optStrParam(ctx, "country", itemIndex),
    proxy: enumParam(ctx, "proxy", itemIndex, PROXY_MODES) ?? "auto",
    maxAgeSec: numParam(ctx, "maxAgeSec", itemIndex),
    webhookId: optStrParam(ctx, "webhookId", itemIndex),
  })
}

export function buildBatchRequestFromParams(
  ctx: GainflowParamReader,
  operation: string,
  itemIndex: number
): Built {
  if (operation === Operation.BatchGet) {
    return buildBatchGetRequest({
      batchId: strParam(ctx, "batchId", itemIndex),
      ...pageParams(ctx, itemIndex),
    })
  }
  if (operation === Operation.BatchCancel) {
    return buildBatchCancelRequest(strParam(ctx, "batchId", itemIndex))
  }
  if (operation !== Operation.BatchCreate) {
    return err(validationError(`Unsupported batch operation: ${operation}`))
  }
  return buildBatchCreateRequest({
    urls: strParam(ctx, "urls", itemIndex),
    formats: strArrayParam(ctx, "formats", itemIndex),
    onlyMainContent: boolParam(ctx, "onlyMainContent", itemIndex, true),
    country: optStrParam(ctx, "country", itemIndex),
    proxy: enumParam(ctx, "proxy", itemIndex, PROXY_MODES) ?? "auto",
    maxAgeSec: numParam(ctx, "maxAgeSec", itemIndex),
    zdr: boolParam(ctx, "zdr", itemIndex, false),
    changeTracking: boolParam(ctx, "changeTracking", itemIndex, false),
    changeTrackingTag: optStrParam(ctx, "changeTrackingTag", itemIndex),
    webhookId: optStrParam(ctx, "webhookId", itemIndex),
  })
}

export function buildAccountRequestFromParams(operation: string): Built {
  if (operation === Operation.AccountGetBalance) {
    return buildAccountBalanceRequest()
  }
  return err(validationError(`Unsupported account operation: ${operation}`))
}
