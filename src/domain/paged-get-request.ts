import type { HttpOperationRequest } from "./request-validators.ts"
import {
  err,
  type GainflowNodeError,
  ok,
  type Result,
  validationError,
} from "./result.ts"

export const MAX_PAGE_LIMIT = 100

export interface PageInput {
  readonly returnAll?: boolean | undefined
  readonly limit?: number | undefined
  readonly cursor?: string | undefined
}

/**
 * A GET list call. With `returnAll` the adapter follows `next_cursor` and
 * merges every page of `listKey`; otherwise one page of `limit` rows (and an
 * optional `cursor` from an earlier answer) is returned.
 */
export function buildPagedGetRequest(
  path: string,
  listKey: string,
  page: PageInput
): Result<HttpOperationRequest, GainflowNodeError> {
  if (page.returnAll) {
    return ok({
      method: "GET",
      path,
      query: { limit: String(MAX_PAGE_LIMIT) },
      collectAll: { listKey },
    })
  }
  const limit = page.limit ?? 50
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_LIMIT) {
    return err(
      validationError(
        `Limit must be an integer between 1 and ${MAX_PAGE_LIMIT}.`
      )
    )
  }
  const cursor = page.cursor?.trim() ?? ""
  return ok({
    method: "GET",
    path,
    query: {
      limit: String(limit),
      ...(cursor.length > 0 ? { cursor } : {}),
    },
  })
}
