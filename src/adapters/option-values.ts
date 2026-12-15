// Allowed values of the node's option dropdowns, read back from n8n.
export const OCR_MODES = ["auto", "enhanced", "force", "off"] as const
export const PROXY_MODES = ["auto", "basic", "stealth"] as const
export const SEARCH_CATEGORIES = [
  "news",
  "research",
  "developer",
  "pdf",
] as const
export const SEARCH_FRESHNESS = ["day", "week", "month", "year"] as const
export const MONITOR_DIFF_MODES = ["text", "json", "semantic"] as const
export const MONITOR_WHEN = [
  "any_change",
  "number_up",
  "number_down",
  "appears",
  "disappears",
] as const
export const MONITOR_ALERT_STYLES = [
  "short",
  "before_after",
  "every_field",
] as const
