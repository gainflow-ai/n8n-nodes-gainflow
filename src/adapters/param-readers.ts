import type { PageInput, ScrapeParsePair } from "../domain/requests.ts"
import { isPlainObject } from "../domain/result.ts"

export interface GainflowParamReader {
  getNodeParameter(
    parameterName: string,
    itemIndex: number,
    fallbackValue?: string | number | boolean | object
  ): unknown
}

export function strParam(
  ctx: GainflowParamReader,
  name: string,
  itemIndex: number,
  fallback = ""
): string {
  const val = ctx.getNodeParameter(name, itemIndex, fallback)
  return typeof val === "string" ? val : fallback
}

export function optStrParam(
  ctx: GainflowParamReader,
  name: string,
  itemIndex: number
): string | undefined {
  const val = ctx.getNodeParameter(name, itemIndex, "")
  if (typeof val !== "string") return undefined
  const trimmed = val.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

export function boolParam(
  ctx: GainflowParamReader,
  name: string,
  itemIndex: number,
  fallback = false
): boolean {
  const val = ctx.getNodeParameter(name, itemIndex, fallback)
  return typeof val === "boolean" ? val : fallback
}

export function numParam(
  ctx: GainflowParamReader,
  name: string,
  itemIndex: number
): number | undefined {
  const val = ctx.getNodeParameter(name, itemIndex, "")
  return typeof val === "number" && Number.isFinite(val) ? val : undefined
}

export function strArrayParam(
  ctx: GainflowParamReader,
  name: string,
  itemIndex: number
): string[] {
  const val = ctx.getNodeParameter(name, itemIndex, [])
  if (!Array.isArray(val)) return []
  return val.filter((v): v is string => typeof v === "string")
}

export function enumParam<T extends string>(
  ctx: GainflowParamReader,
  name: string,
  itemIndex: number,
  allowed: readonly T[]
): T | undefined {
  const val = optStrParam(ctx, name, itemIndex)
  if (!val) return undefined
  return allowed.find((item) => item === val)
}

export function parsePairsParam(
  ctx: GainflowParamReader,
  itemIndex: number
): ScrapeParsePair[] {
  const raw = ctx.getNodeParameter("parse", itemIndex, {})
  if (!isPlainObject(raw)) return []
  const pairs = raw["pair"]
  if (!Array.isArray(pairs)) return []
  const out: ScrapeParsePair[] = []
  for (const item of pairs) {
    if (!isPlainObject(item)) continue
    const key = typeof item["key"] === "string" ? item["key"] : ""
    const selector =
      typeof item["selector"] === "string" ? item["selector"] : ""
    if (key.trim() && selector.trim()) {
      out.push({ key, selector })
    }
  }
  return out
}

export function pageParams(
  ctx: GainflowParamReader,
  itemIndex: number
): PageInput {
  return {
    returnAll: boolParam(ctx, "returnAll", itemIndex, false),
    limit: numParam(ctx, "limit", itemIndex),
    cursor: optStrParam(ctx, "cursor", itemIndex),
  }
}
