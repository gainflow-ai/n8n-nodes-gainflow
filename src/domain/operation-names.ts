// Values of the node's Resource and Operation dropdowns. They are stored in
// saved workflows, so an existing value is never renamed.
export const Resource = {
  Account: "account",
  Batch: "batch",
  Brand: "brand",
  Crawl: "crawl",
  Map: "map",
  Monitor: "monitor",
  Scrape: "scrape",
  Search: "search",
} as const

export type ResourceValue = (typeof Resource)[keyof typeof Resource]

export const Operation = {
  AccountGetBalance: "getBalance",
  BatchCancel: "cancel",
  BatchCreate: "create",
  BatchGet: "get",
  BrandBatchLookup: "batchLookup",
  BrandKybAudit: "kybAudit",
  BrandLookup: "lookup",
  CrawlCancel: "cancel",
  CrawlGet: "get",
  CrawlStart: "start",
  MapSite: "mapSite",
  MonitorCreate: "create",
  MonitorDelete: "delete",
  MonitorGet: "get",
  MonitorGetEvents: "events",
  MonitorGetMany: "list",
  MonitorRun: "run",
  ScrapeUrl: "scrapeUrl",
  SearchWeb: "webSearch",
} as const

export const OPERATIONS_BY_RESOURCE: Record<ResourceValue, readonly string[]> =
  {
    [Resource.Account]: [Operation.AccountGetBalance],
    [Resource.Batch]: [
      Operation.BatchCreate,
      Operation.BatchGet,
      Operation.BatchCancel,
    ],
    [Resource.Brand]: [
      Operation.BrandLookup,
      Operation.BrandKybAudit,
      Operation.BrandBatchLookup,
    ],
    [Resource.Crawl]: [
      Operation.CrawlStart,
      Operation.CrawlGet,
      Operation.CrawlCancel,
    ],
    [Resource.Map]: [Operation.MapSite],
    [Resource.Monitor]: [
      Operation.MonitorCreate,
      Operation.MonitorGet,
      Operation.MonitorGetMany,
      Operation.MonitorDelete,
      Operation.MonitorRun,
      Operation.MonitorGetEvents,
    ],
    [Resource.Scrape]: [Operation.ScrapeUrl],
    [Resource.Search]: [Operation.SearchWeb],
  }
