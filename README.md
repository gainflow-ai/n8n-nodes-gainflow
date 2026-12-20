# n8n-nodes-gainflow

n8n community nodes for [Gainflow](https://gainflow.ai), the web data API for AI agents and automations. Scrape any page or PDF to Markdown or structured JSON, search the web, map and crawl sites, scrape lists of URLs in batches, watch pages for changes, and look up a company's brand kit (logos, colors, fonts, `DESIGN.md`) with a KYB audit (MCC, NAICS, SIC). Includes a credit balance check and HMAC-SHA256 verified webhook triggers.

- **Docs:** https://docs.gainflow.ai/sdks/n8n
- **API key:** https://app.gainflow.ai/api-keys (1,000 free credits a month)
- **Full reference for AI agents:** https://gainflow.ai/llms-full.txt

## Installation

### n8n Community Nodes UI

1. Open **Settings -> Community Nodes** in your n8n instance.
2. Select **Install a community node**.
3. Enter `n8n-nodes-gainflow` and confirm installation.

### Self-Hosted / Docker (npm)

```bash
npm install n8n-nodes-gainflow
```

## Credentials

Create a **Gainflow API** credential (`gainflowApi`):

- **API Key**: Your `gf_live_*` key from `https://app.gainflow.ai/api-keys`.
- **Base URL**: Defaults to `https://api.gainflow.ai`.

n8n tests credentials automatically against `GET /v1/account/balance`.

## Nodes & Operations

### Gainflow (`gainflow`)

Marked `usableAsTool: true` so it can also be attached directly to n8n AI Agent workflows.

| Resource        | Operation     | Endpoint                                             | What it returns and when to use it                                                                                        |
| --------------- | ------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Account**     | `getBalance`  | `GET /v1/account/balance`                            | Your credit balance, reserved credits and plan. Use it to check credits before a large job.                               |
| **Batch**       | `create`      | `POST /v1/batches`                                   | Starts a background scrape of up to 1,000 URLs (one per line) and returns a batch ID.                                     |
| **Batch**       | `get`         | `GET /v1/batches/{batch_id}`                         | A batch's progress and the pages scraped so far. Supports Return All and Limit.                                           |
| **Batch**       | `cancel`      | `POST /v1/batches/{batch_id}/cancel`                 | Stops a queued or running batch.                                                                                          |
| **Brand & KYB** | `lookup`      | `POST /v1/brands/lookup` / `GET /v1/brands/{domain}` | A brand's logos, colors, fonts and `DESIGN.md` (`format=design_md`) for a domain, URL or work email.                      |
| **Brand & KYB** | `kybAudit`    | `POST /v1/brands/lookup`                             | Merchant KYB, Visa/Mastercard MCC, NAICS 2022, PKD 2025, SIC and compliance checks for a domain, URL or work email.       |
| **Brand & KYB** | `batchLookup` | `POST /v1/brands/batch`                              | Brand profiles (and optionally KYB data) for up to 25 domains in one call.                                                |
| **Crawl**       | `start`       | `POST /v1/crawl`                                     | Starts reading a site section by following links from one page (up to 500 pages) and returns a crawl ID.                  |
| **Crawl**       | `get`         | `GET /v1/crawls/{crawl_id}`                          | A crawl's progress and the pages read so far. Supports Return All and Limit.                                              |
| **Crawl**       | `cancel`      | `POST /v1/crawls/{crawl_id}/cancel`                  | Stops a queued or running crawl.                                                                                          |
| **Map**         | `mapSite`     | `POST /v1/map`                                       | The page URLs found on a website. Use it to see what exists before you scrape or crawl.                                   |
| **Monitor**     | `create`      | `POST /v1/monitors`                                  | Watches a URL on a schedule (`interval_sec >= 300`, `text` / `json` / `semantic` diffs) and reports changes.              |
| **Monitor**     | `get`         | `GET /v1/monitors/{monitor_id}`                      | One monitor's settings and status.                                                                                        |
| **Monitor**     | `list`        | `GET /v1/monitors`                                   | The monitors on your account (Get Many, with Return All and Limit).                                                       |
| **Monitor**     | `delete`      | `DELETE /v1/monitors/{monitor_id}`                   | Deletes a monitor and its recorded events.                                                                                |
| **Monitor**     | `run`         | `POST /v1/monitors/{monitor_id}/run`                 | Queues a check right away instead of waiting for the next scheduled run.                                                  |
| **Monitor**     | `events`      | `GET /v1/monitors/{monitor_id}/events`               | A monitor's recorded checks and changes, newest first (Get Events, with Return All and Limit).                            |
| **Web Scrape**  | `scrapeUrl`   | `POST /v1/scrape`                                    | A page or PDF as Markdown, HTML, links, images, screenshots, CSS selector values or LLM JSON Schema extraction.           |
| **Web Search**  | `webSearch`   | `POST /v1/search`                                    | Titles, links and snippets for a query, with country, language, category and freshness filters. Snippets can be days old. |

**Proxy Mode.** Scrape, Crawl, Batch and Monitor offer Auto, Basic and Complex. Auto picks the right mode for each page. Complex is for pages that need a full browser and costs 2 credits a page (it sends `proxy: "stealth"` to the API).

**Compare With Last Read.** Scrape > Scrape URL and Batch > Create can say what changed on a page since your last read of it, at no extra credits. The answer carries `change_tracking` with a `status` (`new`, `changed`, `unchanged` or `unavailable`) and a line-by-line `diff`: on a scrape in `data.change_tracking`, on a batch in each item's `result.change_tracking`. Put an IF node on the status to go on only when something changed. A **History Tag** keeps a separate history, so two workflows that read the same page do not use up each other's changes.

**Returning lists.** Batch > Get, Crawl > Get and Monitor > Get Many / Get Events accept **Return All** (follows the API cursor and merges every page into one item) or a **Limit** of 1 to 100 with an optional **Cursor** from the previous answer's `next_cursor`.

**Webhook ID.** Monitor > Create, Crawl > Start and Batch > Create take an optional Gainflow webhook UUID to notify when the job finishes or the page changes. The **Gainflow Trigger** node below registers one for you.

### Gainflow Trigger (`gainflowTrigger`)

Receives signed webhook events (`monitor.changed`, `batch.completed`, `crawl.completed`):

- **Automatic Registration**: When **Gainflow API** credentials are attached, n8n registers the webhook on `POST /v1/webhooks`, stores the returned `whsec_*` signing secret in workflow static data, paginates `GET /v1/webhooks?limit=100` to detect drift, and cleans up on workflow deactivation.
- **Manual Signing Secret Mode**: **Gainflow API** credentials are optional (`required: false`). You can paste an existing `whsec_*` secret into **Signing Secret** without attaching API credentials.
- **HMAC-SHA256 Verification**: Validates `X-Gainflow-Signature` (`t=<unix_sec>,v1=<hex>`) against `${timestamp}.${rawBody}` using the full `whsec_*` secret in constant time (`timingSafeEqual`) and returns HTTP `401` on invalid or expired signatures.

For a price alert workflow, [preview a competitor pricing monitor](https://gainflow.ai/monitors/competitor-pricing) and [check the webhook payload](https://docs.gainflow.ai/guides/price-change-webhook) before connecting the trigger to Slack. For a one-time extraction, [compare sample PDF tables with their Markdown output](https://gainflow.ai/tools/pdf-to-markdown) and [check when to use OCR](https://docs.gainflow.ai/guides/pdf-to-markdown).

## Development

```bash
pnpm install
pnpm run build
pnpm run typecheck
pnpm run lint
pnpm run test
```

Releases are published to npm from this repository by GitHub Actions with a provenance statement (`.github/workflows/publish.yml`).

## Support

Questions and bug reports: [GitHub issues](https://github.com/gainflow-ai/n8n-nodes-gainflow/issues) or hello@gainflow.ai. API docs: [docs.gainflow.ai](https://docs.gainflow.ai).
