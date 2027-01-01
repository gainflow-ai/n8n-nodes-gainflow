import type { INodeProperties } from "n8n-workflow"
import {
  changeTrackingFields,
  COUNTRY_DESCRIPTION,
  pagingFields,
  proxyOptions,
  showFor,
} from "./shared-fields.ts"

const showCreate = showFor("batch", "create")
const showWithId = showFor("batch", "get", "cancel")

export const batchOperations: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: { show: { resource: ["batch"] } },
    options: [
      {
        name: "Cancel",
        value: "cancel",
        description:
          "Stops a queued or running batch. Use it when you started a batch by mistake or no longer need it",
        action: "Cancel a batch",
      },
      {
        name: "Create",
        value: "create",
        description:
          "Scrapes up to 10,000 URLs in one background job (1,000 on Free). Returns a batch ID to check later",
        action: "Create a batch",
      },
      {
        name: "Get",
        value: "get",
        description:
          "Returns a batch's progress and the pages scraped so far. Use it to check whether a batch has finished",
        action: "Get a batch",
      },
    ],
    default: "create",
  },
]

export const batchFields: INodeProperties[] = [
  {
    displayName: "URLs",
    name: "urls",
    type: "string",
    typeOptions: { rows: 6 },
    required: true,
    default: "",
    placeholder: "https://gainflow.ai/pricing\nhttps://docs.gainflow.ai",
    displayOptions: showCreate,
    description:
      "Public http:// or https:// URLs to scrape, one per line (up to 10,000 on paid plans, 1,000 on Free).",
  },
  {
    displayName: "Batch ID",
    name: "batchId",
    type: "string",
    required: true,
    default: "",
    placeholder: "00000000-0000-4000-8000-000000000000",
    displayOptions: showWithId,
    description: "ID returned when the batch was created.",
  },
  {
    displayName: "Formats",
    name: "formats",
    type: "multiOptions",
    displayOptions: showCreate,
    options: [
      { name: "HTML", value: "html" },
      { name: "Links", value: "links" },
      { name: "Markdown", value: "markdown" },
      { name: "Raw HTML", value: "raw_html" },
    ],
    default: ["markdown"],
    description: "Output formats to return for each page.",
  },
  {
    displayName: "Only Main Content",
    name: "onlyMainContent",
    type: "boolean",
    default: true,
    displayOptions: showCreate,
    description: "Whether to strip navigation, footers and page chrome.",
  },
  {
    displayName: "Proxy Mode",
    name: "proxy",
    type: "options",
    displayOptions: showCreate,
    options: proxyOptions,
    default: "auto",
    description: "How each page is fetched.",
  },
  {
    displayName: "Country",
    name: "country",
    type: "string",
    default: "",
    placeholder: "US",
    displayOptions: showCreate,
    description: COUNTRY_DESCRIPTION,
  },
  {
    displayName: "Max Cache Age (Seconds)",
    name: "maxAgeSec",
    type: "number",
    typeOptions: { minValue: 0, maxValue: 604800 },
    default: 86400,
    displayOptions: showCreate,
    description:
      "Maximum age of a saved copy to reuse (0 always fetches each page again).",
  },
  {
    displayName: "Zero Data Retention (ZDR)",
    name: "zdr",
    type: "boolean",
    default: false,
    displayOptions: showCreate,
    description:
      "Whether to skip saving this batch's pages and caches. Requires the Scale or Enterprise plan (or always-on ZDR).",
  },
  ...changeTrackingFields("batch", "create"),
  {
    displayName: "Webhook ID",
    name: "webhookId",
    type: "string",
    default: "",
    placeholder: "00000000-0000-4000-8000-000000000000",
    displayOptions: showCreate,
    description:
      "Optional Gainflow webhook UUID to notify when the batch finishes.",
  },
  ...pagingFields("batch", "get"),
]
