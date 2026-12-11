import type { INodeProperties } from "n8n-workflow"
import {
  COUNTRY_DESCRIPTION,
  pagingFields,
  proxyOptions,
  showFor,
} from "./shared-fields.ts"

const showStart = showFor("crawl", "start")
const showWithId = showFor("crawl", "get", "cancel")

export const crawlOperations: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: { show: { resource: ["crawl"] } },
    options: [
      {
        name: "Cancel",
        value: "cancel",
        description:
          "Stops a queued or running crawl. Use it when you started a crawl by mistake or no longer need it",
        action: "Cancel a crawl",
      },
      {
        name: "Get",
        value: "get",
        description:
          "Returns a crawl's progress and the pages read so far. Use it to check whether a crawl has finished",
        action: "Get a crawl",
      },
      {
        name: "Start",
        value: "start",
        description:
          "Starts reading a whole site section by following links from one page. Returns a crawl ID to check later",
        action: "Start a crawl",
      },
    ],
    default: "start",
  },
]

export const crawlFields: INodeProperties[] = [
  {
    displayName: "URL",
    name: "url",
    type: "string",
    required: true,
    default: "",
    placeholder: "https://docs.gainflow.ai",
    displayOptions: showStart,
    description: "Public http:// or https:// address where the crawl starts.",
  },
  {
    displayName: "Crawl ID",
    name: "crawlId",
    type: "string",
    required: true,
    default: "",
    placeholder: "00000000-0000-4000-8000-000000000000",
    displayOptions: showWithId,
    description: "ID returned when the crawl was started.",
  },
  {
    displayName: "Max Pages",
    name: "maxPages",
    type: "number",
    typeOptions: { minValue: 1, maxValue: 500 },
    default: 25,
    displayOptions: showStart,
    description: "Maximum number of pages to read (1 to 500).",
  },
  {
    displayName: "Max Depth",
    name: "maxDepth",
    type: "number",
    typeOptions: { minValue: 0, maxValue: 5 },
    default: 2,
    displayOptions: showStart,
    description: "How many links away from the first page to follow (0 to 5).",
  },
  {
    displayName: "Include Paths",
    name: "includePaths",
    type: "string",
    default: "",
    placeholder: "/docs, /guides",
    displayOptions: showStart,
    description:
      "Comma-separated path patterns. When set, only matching pages are read.",
  },
  {
    displayName: "Exclude Paths",
    name: "excludePaths",
    type: "string",
    default: "",
    placeholder: "/blog",
    displayOptions: showStart,
    description: "Comma-separated path patterns to skip.",
  },
  {
    displayName: "Allow Subdomains",
    name: "allowSubdomains",
    type: "boolean",
    default: false,
    displayOptions: showStart,
    description: "Whether the crawl may follow links to subdomains.",
  },
  {
    displayName: "Ignore Query Parameters",
    name: "ignoreQueryParameters",
    type: "boolean",
    default: false,
    displayOptions: showStart,
    description:
      "Whether to treat URLs that differ only by query string as one page.",
  },
  {
    displayName: "Formats",
    name: "formats",
    type: "multiOptions",
    displayOptions: showStart,
    options: [
      { name: "HTML", value: "html" },
      { name: "Links", value: "links" },
      { name: "Markdown", value: "markdown" },
    ],
    default: ["markdown"],
    description: "Output formats to return for each page.",
  },
  {
    displayName: "Only Main Content",
    name: "onlyMainContent",
    type: "boolean",
    default: true,
    displayOptions: showStart,
    description: "Whether to strip navigation, footers and page chrome.",
  },
  {
    displayName: "Proxy Mode",
    name: "proxy",
    type: "options",
    displayOptions: showStart,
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
    displayOptions: showStart,
    description: COUNTRY_DESCRIPTION,
  },
  {
    displayName: "Max Cache Age (Seconds)",
    name: "maxAgeSec",
    type: "number",
    typeOptions: { minValue: 0, maxValue: 604800 },
    default: 86400,
    displayOptions: showStart,
    description:
      "Maximum age of a saved copy to reuse (0 always fetches the page again).",
  },
  {
    displayName: "Webhook ID",
    name: "webhookId",
    type: "string",
    default: "",
    placeholder: "00000000-0000-4000-8000-000000000000",
    displayOptions: showStart,
    description:
      "Optional Gainflow webhook UUID to notify when the crawl finishes.",
  },
  ...pagingFields("crawl", "get"),
]
