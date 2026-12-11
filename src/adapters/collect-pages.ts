import {
  err,
  type GainflowNodeError,
  isPlainObject,
  type JsonValue,
  ok,
  type Result,
  toJsonObject,
  type JsonObject,
  validationError,
} from "../domain/result.ts"
import type { GainflowHttpPort, GainflowHttpRequest } from "./http-port.ts"

// 100 rows a page: stops at 10,000 rows so a runaway cursor cannot loop.
const MAX_PAGES = 100

function readNextCursor(page: JsonObject): string | undefined {
  const cursor = page["next_cursor"]
  return page["has_more"] === true && typeof cursor === "string"
    ? cursor
    : undefined
}

function readRows(page: JsonObject, listKey: string): JsonValue[] {
  const rows = page[listKey]
  return Array.isArray(rows) ? rows : []
}

/**
 * Reads every page of a cursor-paginated list and returns the first page's
 * fields with `listKey` holding all rows and `has_more` false.
 */
export async function collectPages(
  port: GainflowHttpPort,
  req: GainflowHttpRequest,
  listKey: string
): Promise<Result<JsonObject, GainflowNodeError>> {
  const rows: JsonValue[] = []
  let first: JsonObject | undefined
  let cursor: string | undefined
  for (let pageNo = 0; pageNo < MAX_PAGES; pageNo++) {
    const res = await port.request({
      ...req,
      query: { ...req.query, ...(cursor ? { cursor } : {}) },
    })
    if (!res.ok) return res
    const page = isPlainObject(res.value.json)
      ? toJsonObject(res.value.json)
      : null
    if (!page) {
      return err(
        validationError("Gainflow returned an unexpected list answer.")
      )
    }
    first ??= page
    rows.push(...readRows(page, listKey))
    cursor = readNextCursor(page)
    if (cursor === undefined) break
  }
  return ok({
    ...first,
    [listKey]: rows,
    has_more: cursor !== undefined,
    next_cursor: cursor ?? null,
  })
}
