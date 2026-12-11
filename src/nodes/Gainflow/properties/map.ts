import type { INodeProperties } from "n8n-workflow"
import { COUNTRY_DESCRIPTION, showFor } from "./shared-fields.ts"

const showMap = showFor("map", "mapSite")

export const mapOperations: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: { show: { resource: ["map"] } },
    options: [
      {
        name: "Map a Site",
        value: "mapSite",
        description:
          "Lists the page URLs found on a website. Use it to see which pages exist before you scrape or crawl them",
        action: "Map a site",
      },
    ],
    default: "mapSite",
  },
]

export const mapFields: INodeProperties[] = [
  {
    displayName: "URL",
    name: "url",
    type: "string",
    required: true,
    default: "",
    placeholder: "https://docs.gainflow.ai",
    displayOptions: showMap,
    description: "Public http:// or https:// address of the site to map.",
  },
  {
    displayName: "Search",
    name: "search",
    type: "string",
    default: "",
    placeholder: "webhooks",
    displayOptions: showMap,
    description:
      "Optional word to keep only URLs that match it (200 characters at most).",
  },
  {
    displayName: "Max URLs",
    name: "maxUrls",
    type: "number",
    typeOptions: { minValue: 1, maxValue: 5000 },
    default: 100,
    displayOptions: showMap,
    description: "Maximum number of URLs to return (1 to 5000).",
  },
  {
    displayName: "Include Subdomains",
    name: "includeSubdomains",
    type: "boolean",
    default: false,
    displayOptions: showMap,
    description: "Whether to also list pages on subdomains of the site.",
  },
  {
    displayName: "Country",
    name: "country",
    type: "string",
    default: "",
    placeholder: "US",
    displayOptions: showMap,
    description: COUNTRY_DESCRIPTION,
  },
]
