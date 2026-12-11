import type { INodeProperties } from "n8n-workflow"
import { accountOperations } from "./account.ts"
import { batchFields, batchOperations } from "./batch.ts"
import { brandFields, brandOperations } from "./brand.ts"
import { crawlFields, crawlOperations } from "./crawl.ts"
import { mapFields, mapOperations } from "./map.ts"
import { monitorManageFields } from "./monitor-manage.ts"
import { monitorFields, monitorOperations } from "./monitor.ts"
import { scrapeFields, scrapeOperations } from "./scrape.ts"
import { searchFields, searchOperations } from "./search.ts"

const resourceProperty: INodeProperties = {
  displayName: "Resource",
  name: "resource",
  type: "options",
  noDataExpression: true,
  options: [
    { name: "Account", value: "account" },
    { name: "Batch", value: "batch" },
    { name: "Brand & KYB", value: "brand" },
    { name: "Crawl", value: "crawl" },
    { name: "Map", value: "map" },
    { name: "Monitor", value: "monitor" },
    { name: "Web Scrape", value: "scrape" },
    { name: "Web Search", value: "search" },
  ],
  default: "brand",
}

export const gainflowProperties: INodeProperties[] = [
  resourceProperty,
  ...accountOperations,
  ...batchOperations,
  ...batchFields,
  ...brandOperations,
  ...brandFields,
  ...crawlOperations,
  ...crawlFields,
  ...mapOperations,
  ...mapFields,
  ...monitorOperations,
  ...monitorFields,
  ...monitorManageFields,
  ...scrapeOperations,
  ...scrapeFields,
  ...searchOperations,
  ...searchFields,
]
