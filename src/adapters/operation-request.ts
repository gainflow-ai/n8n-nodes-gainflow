import { Operation, Resource } from "../domain/operation-names.ts"
import type { HttpOperationRequest } from "../domain/requests.ts"
import {
  err,
  type GainflowNodeError,
  type Result,
  validationError,
} from "../domain/result.ts"
import { buildBrandRequestFromParams } from "./brand-params.ts"
import {
  buildAccountRequestFromParams,
  buildBatchRequestFromParams,
  buildCrawlRequestFromParams,
  buildMapRequestFromParams,
} from "./job-params.ts"
import { buildMonitorRequestFromParams } from "./monitor-params.ts"
import type { GainflowParamReader } from "./param-readers.ts"
import {
  buildScrapeOperationRequest,
  buildSearchOperationRequest,
} from "./scrape-search-params.ts"

/** Turns the node's Resource, Operation and fields into one API request. */
export function buildOperationRequest(
  ctx: GainflowParamReader,
  resource: string,
  operation: string,
  itemIndex: number
): Result<HttpOperationRequest, GainflowNodeError> {
  switch (resource) {
    case Resource.Account:
      return buildAccountRequestFromParams(operation)
    case Resource.Batch:
      return buildBatchRequestFromParams(ctx, operation, itemIndex)
    case Resource.Brand:
      return buildBrandRequestFromParams(ctx, operation, itemIndex)
    case Resource.Crawl:
      return buildCrawlRequestFromParams(ctx, operation, itemIndex)
    case Resource.Map:
      if (operation === Operation.MapSite) {
        return buildMapRequestFromParams(ctx, itemIndex)
      }
      break
    case Resource.Monitor:
      return buildMonitorRequestFromParams(ctx, operation, itemIndex)
    case Resource.Scrape:
      if (operation === Operation.ScrapeUrl) {
        return buildScrapeOperationRequest(ctx, itemIndex)
      }
      break
    case Resource.Search:
      if (operation === Operation.SearchWeb) {
        return buildSearchOperationRequest(ctx, itemIndex)
      }
      break
    default:
      break
  }
  return err(validationError(`Unsupported operation: ${resource}.${operation}`))
}
