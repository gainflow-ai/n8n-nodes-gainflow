import type { INodeProperties } from "n8n-workflow"
import { proxyOptions } from "./shared-fields.ts"

export const monitorOperations: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ["monitor"],
      },
    },
    options: [
      {
        name: "Create",
        value: "create",
        description:
          "Watches a public URL on a schedule and reports when it changes. Use it to track prices, stock or text",
        action: "Create a monitor",
      },
      {
        name: "Delete",
        value: "delete",
        description:
          "Deletes a monitor and its recorded events. Use it when you no longer need to watch the page",
        action: "Delete a monitor",
      },
      {
        name: "Get",
        value: "get",
        description:
          "Returns one monitor's settings and status. Use it to check what a monitor watches and when it last ran",
        action: "Get a monitor",
      },
      {
        name: "Get Events",
        value: "events",
        description:
          "Returns a monitor's recorded checks and changes, newest first. Use it to see what changed on the page",
        action: "Get monitor events",
      },
      {
        name: "Get Many",
        value: "list",
        description:
          "Returns the monitors on your account. Use it to find a monitor's ID or review what you are watching",
        action: "Get many monitors",
      },
      {
        name: "Run Now",
        value: "run",
        description:
          "Queues a check of the page right away instead of waiting for the next scheduled run",
        action: "Run a monitor now",
      },
    ],
    default: "create",
  },
]

export const monitorFields: INodeProperties[] = [
  {
    displayName: "URL",
    name: "url",
    type: "string",
    required: true,
    default: "",
    placeholder: "https://gainflow.ai/pricing",
    displayOptions: {
      show: {
        resource: ["monitor"],
        operation: ["create"],
      },
    },
    description: "Public http:// or https:// URL to monitor.",
  },
  {
    displayName: "Name",
    name: "name",
    type: "string",
    default: "",
    placeholder: "Competitor Pricing Page",
    displayOptions: {
      show: {
        resource: ["monitor"],
        operation: ["create"],
      },
    },
    description: "Optional human-readable monitor name.",
  },
  {
    displayName: "Interval (Seconds)",
    name: "intervalSec",
    type: "number",
    typeOptions: { minValue: 300, maxValue: 604800 },
    default: 3600,
    displayOptions: {
      show: {
        resource: ["monitor"],
        operation: ["create"],
      },
    },
    description: "Check interval in seconds (minimum 300 seconds).",
  },
  {
    displayName: "Diff Mode",
    name: "diffMode",
    type: "options",
    displayOptions: {
      show: {
        resource: ["monitor"],
        operation: ["create"],
      },
    },
    options: [
      { name: "JSON", value: "json" },
      { name: "Semantic", value: "semantic" },
      { name: "Text", value: "text" },
    ],
    default: "text",
    description: "Change comparison mode between snapshots.",
  },
  {
    displayName: "Semantic Prompt",
    name: "prompt",
    type: "string",
    default: "",
    displayOptions: {
      show: {
        resource: ["monitor"],
        operation: ["create"],
      },
    },
    description:
      "Prompt describing meaningful changes (required for Semantic diff mode).",
  },
  {
    displayName: "Trigger Condition",
    name: "when",
    type: "options",
    displayOptions: {
      show: {
        resource: ["monitor"],
        operation: ["create"],
      },
    },
    options: [
      { name: "Any Change", value: "any_change" },
      { name: "Appears", value: "appears" },
      { name: "Disappears", value: "disappears" },
      { name: "Number Down", value: "number_down" },
      { name: "Number Up", value: "number_up" },
    ],
    default: "any_change",
    description: "Condition that fires a monitor change event.",
  },
  {
    displayName: "Alert Message Style",
    name: "alertStyle",
    type: "options",
    displayOptions: {
      show: {
        resource: ["monitor"],
        operation: ["create"],
      },
    },
    options: [
      { name: "Default (Short)", value: "" },
      { name: "Short", value: "short" },
      { name: "Before and After", value: "before_after" },
      { name: "Every Field", value: "every_field" },
    ],
    default: "",
    description:
      "Optional alert formatting style for Telegram, Slack, and email notifications.",
  },
  {
    displayName: "Render JavaScript",
    name: "renderJs",
    type: "boolean",
    default: false,
    displayOptions: {
      show: {
        resource: ["monitor"],
        operation: ["create"],
      },
    },
    description:
      "Whether to render client-side JavaScript during monitor checks.",
  },
  {
    displayName: "Proxy Mode",
    name: "proxy",
    type: "options",
    displayOptions: {
      show: {
        resource: ["monitor"],
        operation: ["create"],
      },
    },
    options: proxyOptions,
    default: "auto",
    description: "How the monitored page is fetched on each check.",
  },
  {
    displayName: "Country",
    name: "country",
    type: "string",
    default: "",
    placeholder: "US",
    displayOptions: {
      show: {
        resource: ["monitor"],
        operation: ["create"],
      },
    },
    description: "Optional ISO-3166-1 alpha-2 country code.",
  },
  {
    displayName: "Webhook ID",
    name: "webhookId",
    type: "string",
    default: "",
    placeholder: "00000000-0000-4000-8000-000000000000",
    displayOptions: {
      show: {
        resource: ["monitor"],
        operation: ["create"],
      },
    },
    description: "Optional Gainflow webhook UUID to notify on changes.",
  },
]
