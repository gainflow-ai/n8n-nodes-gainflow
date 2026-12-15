import type { INodeProperties } from "n8n-workflow"
import { changeTrackingFields, proxyOptions } from "./shared-fields.ts"

const showScrape = { show: { resource: ["scrape"], operation: ["scrapeUrl"] } }

export const scrapeOperations: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: { show: { resource: ["scrape"] } },
    options: [
      {
        name: "Scrape URL",
        value: "scrapeUrl",
        description:
          "Returns a page or PDF as clean Markdown, HTML, links or structured JSON. Use it when you have the URL",
        action: "Scrape a URL",
      },
    ],
    default: "scrapeUrl",
  },
]

export const scrapeFields: INodeProperties[] = [
  {
    displayName: "URL",
    name: "url",
    type: "string",
    required: true,
    default: "",
    placeholder: "https://gainflow.ai/pricing",
    displayOptions: showScrape,
    description: "Public http:// or https:// URL to scrape.",
  },
  {
    displayName: "Formats",
    name: "formats",
    type: "multiOptions",
    displayOptions: showScrape,
    options: [
      { name: "HTML", value: "html" },
      { name: "Images", value: "images" },
      { name: "Links", value: "links" },
      { name: "Markdown", value: "markdown" },
      { name: "Raw HTML", value: "raw_html" },
      { name: "Screenshot", value: "screenshot" },
      { name: "Structured", value: "structured" },
    ],
    default: ["markdown"],
    description: "Output formats to return from the scraped page.",
  },
  {
    displayName: "Only Main Content",
    name: "onlyMainContent",
    type: "boolean",
    default: true,
    displayOptions: showScrape,
    description: "Whether to strip navigation, footers, and chrome.",
  },
  {
    displayName: "Max Tokens",
    name: "maxTokens",
    type: "number",
    typeOptions: { minValue: 100, maxValue: 200000 },
    default: 0,
    displayOptions: showScrape,
    description: "Optional token cap for Markdown output (0 disables cap).",
  },
  {
    displayName: "CSS Selectors (Parse)",
    name: "parse",
    type: "fixedCollection",
    typeOptions: { multipleValues: true },
    default: {},
    displayOptions: showScrape,
    description: "Optional key and CSS selector pairs to extract text values.",
    options: [
      {
        name: "pair",
        displayName: "Selector Pair",
        values: [
          {
            displayName: "Key",
            name: "key",
            type: "string",
            default: "",
            placeholder: "price",
          },
          {
            displayName: "CSS Selector",
            name: "selector",
            type: "string",
            default: "",
            placeholder: ".price",
          },
        ],
      },
    ],
  },
  {
    displayName: "Extract Prompt",
    name: "extractPrompt",
    type: "string",
    default: "",
    displayOptions: showScrape,
    description: "Optional LLM extraction prompt for structured JSON output.",
  },
  {
    displayName: "Extract Schema JSON",
    name: "extractSchemaJson",
    type: "string",
    typeOptions: { rows: 4 },
    default: "",
    placeholder: '{"type":"object","properties":{"title":{"type":"string"}}}',
    displayOptions: showScrape,
    description:
      "Optional JSON Schema string describing the extracted JSON shape.",
  },
  {
    displayName: "OCR Mode",
    name: "ocr",
    type: "options",
    displayOptions: showScrape,
    options: [
      { name: "Auto", value: "auto" },
      { name: "Enhanced (Charts & Tables)", value: "enhanced" },
      { name: "Force", value: "force" },
      { name: "Off", value: "off" },
    ],
    default: "auto",
    description: "OCR handling for PDFs and scanned documents.",
  },
  {
    displayName: "Proxy Mode",
    name: "proxy",
    type: "options",
    displayOptions: showScrape,
    options: proxyOptions,
    default: "auto",
    description: "How the page is fetched.",
  },
  {
    displayName: "Country",
    name: "country",
    type: "string",
    default: "",
    placeholder: "US",
    displayOptions: showScrape,
    description: "Optional ISO-3166-1 alpha-2 country code.",
  },
  {
    displayName: "Max Cache Age (Seconds)",
    name: "maxAgeSec",
    type: "number",
    typeOptions: { minValue: 0, maxValue: 604800 },
    default: 86400,
    displayOptions: showScrape,
    description:
      "Maximum cached response age in seconds (0 always fetches the page again).",
  },
  {
    displayName: "Render JavaScript",
    name: "renderJs",
    type: "boolean",
    default: false,
    displayOptions: showScrape,
    description:
      "Whether to render client-side JavaScript in a headless browser.",
  },
  {
    displayName: "Zero Data Retention (ZDR)",
    name: "zdr",
    type: "boolean",
    default: false,
    displayOptions: showScrape,
    description:
      "Whether to skip persisting request payloads and caches. Requires Scale or Enterprise plan (or always-on ZDR).",
  },
  ...changeTrackingFields("scrape", "scrapeUrl"),
]
