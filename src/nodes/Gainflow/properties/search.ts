import type { INodeProperties } from "n8n-workflow"

const showSearch = { show: { resource: ["search"], operation: ["webSearch"] } }

export const searchOperations: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: { show: { resource: ["search"] } },
    options: [
      {
        name: "Search Pages",
        value: "webSearch",
        description:
          "Searches the web and returns titles, links and snippets. Use it to find pages; snippets can be days old, so open a page to confirm current facts",
        action: "Search the web",
      },
    ],
    default: "webSearch",
  },
]

export const searchFields: INodeProperties[] = [
  {
    displayName: "Query",
    name: "query",
    type: "string",
    required: true,
    default: "",
    placeholder: "stripe webhook signature verification",
    displayOptions: showSearch,
    description: "Search query string.",
  },
  {
    displayName: "Limit",
    name: "limit",
    type: "number",
    typeOptions: { minValue: 1, maxValue: 20 },
    default: 5,
    displayOptions: showSearch,
    description: "Maximum number of search results to return (1-20).",
  },
  {
    displayName: "Country",
    name: "country",
    type: "string",
    default: "US",
    placeholder: "US",
    displayOptions: showSearch,
    description: "ISO-3166-1 alpha-2 country code.",
  },
  {
    displayName: "Language",
    name: "language",
    type: "string",
    default: "",
    placeholder: "en",
    displayOptions: showSearch,
    description: "Optional 2-letter lowercase ISO language code.",
  },
  {
    displayName: "Category",
    name: "category",
    type: "options",
    displayOptions: showSearch,
    options: [
      { name: "All", value: "" },
      { name: "Developer", value: "developer" },
      { name: "News", value: "news" },
      { name: "PDF", value: "pdf" },
      { name: "Research", value: "research" },
    ],
    default: "",
    description: "Optional vertical search filter.",
  },
  {
    displayName: "Freshness",
    name: "freshness",
    type: "options",
    displayOptions: showSearch,
    options: [
      { name: "Any Time", value: "" },
      { name: "Past Day", value: "day" },
      { name: "Past Month", value: "month" },
      { name: "Past Week", value: "week" },
      { name: "Past Year", value: "year" },
    ],
    default: "",
    description: "Optional recency filter for search results.",
  },
  {
    displayName: "Include Domains",
    name: "includeDomains",
    type: "string",
    default: "",
    placeholder: "docs.stripe.com, gainflow.ai",
    displayOptions: showSearch,
    description: "Comma-separated domains to restrict results to.",
  },
  {
    displayName: "Exclude Domains",
    name: "excludeDomains",
    type: "string",
    default: "",
    placeholder: "pinterest.com",
    displayOptions: showSearch,
    description: "Comma-separated domains to exclude from results.",
  },
  {
    displayName: "Max Snippet Chars",
    name: "maxSnippetChars",
    type: "number",
    typeOptions: { minValue: 100, maxValue: 4000 },
    default: 2000,
    displayOptions: showSearch,
    description: "Maximum snippet length in characters per result.",
  },
  {
    displayName: "Scrape Results",
    name: "scrapeResults",
    type: "boolean",
    default: false,
    displayOptions: showSearch,
    description: "Whether to scrape top search results into Markdown inline.",
  },
  {
    displayName: "Zero Data Retention (ZDR)",
    name: "zdr",
    type: "boolean",
    default: false,
    displayOptions: showSearch,
    description:
      "Whether to skip persisting request payloads and caches. Requires Scale or Enterprise plan (or always-on ZDR).",
  },
]
