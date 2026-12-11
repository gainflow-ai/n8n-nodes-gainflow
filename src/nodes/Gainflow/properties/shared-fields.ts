import type {
  IDisplayOptions,
  INodeProperties,
  INodePropertyOptions,
} from "n8n-workflow"
import {
  SCRAPE_BASE_CREDITS,
  STEALTH_CREDITS,
} from "../../../domain/pricing.gen.ts"

/** Shows a field for the given operations of one resource. */
export function showFor(
  resource: string,
  ...operations: string[]
): IDisplayOptions {
  return { show: { resource: [resource], operation: operations } }
}

/** The API values stay `auto`, `basic` and `stealth`; the dropdown says Complex. */
export const proxyOptions: INodePropertyOptions[] = [
  {
    name: "Auto",
    value: "auto",
    description: "Picks the right mode for each page",
  },
  {
    name: "Basic",
    value: "basic",
    description: `Standard fetch (${SCRAPE_BASE_CREDITS} credit a page)`,
  },
  {
    name: "Complex",
    value: "stealth",
    description: `For pages that need a full browser (${STEALTH_CREDITS} credits a page)`,
  },
]

export const COUNTRY_DESCRIPTION = "Optional ISO-3166-1 alpha-2 country code."

/** Return All, Limit and Cursor for the operations that list rows. */
export function pagingFields(
  resource: string,
  ...operations: string[]
): INodeProperties[] {
  return [
    {
      displayName: "Return All",
      name: "returnAll",
      type: "boolean",
      default: false,
      displayOptions: showFor(resource, ...operations),
      description: "Whether to return all results or only up to a given limit",
    },
    {
      displayName: "Limit",
      name: "limit",
      type: "number",
      typeOptions: { minValue: 1, maxValue: 100 },
      default: 50,
      displayOptions: {
        show: {
          resource: [resource],
          operation: operations,
          returnAll: [false],
        },
      },
      description: "Max number of results to return",
    },
    {
      displayName: "Cursor",
      name: "cursor",
      type: "string",
      default: "",
      displayOptions: {
        show: {
          resource: [resource],
          operation: operations,
          returnAll: [false],
        },
      },
      description:
        "Optional next_cursor from an earlier answer, to read the next page",
    },
  ]
}
