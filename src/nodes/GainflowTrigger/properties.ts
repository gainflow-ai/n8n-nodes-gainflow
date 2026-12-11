import type { INodeProperties } from "n8n-workflow"

export const gainflowTriggerProperties: INodeProperties[] = [
  {
    displayName: "Events",
    name: "events",
    type: "multiOptions",
    required: true,
    options: [
      { name: "Batch Completed", value: "batch.completed" },
      { name: "Crawl Completed", value: "crawl.completed" },
      { name: "Monitor Changed", value: "monitor.changed" },
    ],
    default: ["monitor.changed"],
    description: "Gainflow webhook events that trigger this workflow.",
  },
  {
    displayName: "Verify Signature",
    name: "verifySignature",
    type: "boolean",
    default: true,
    description:
      "Whether to verify the X-Gainflow-Signature HMAC-SHA256 header.",
  },
  {
    displayName: "Signing Secret",
    name: "signingSecret",
    type: "string",
    typeOptions: { password: true },
    default: "",
    description:
      "Optional manual whsec_* signing secret. Falls back to the secret captured during automatic registration.",
  },
  {
    displayName: "Timestamp Tolerance (Seconds)",
    name: "toleranceSec",
    type: "number",
    typeOptions: { minValue: 0 },
    default: 300,
    description:
      "Maximum allowed clock skew in seconds for webhook signature timestamps.",
  },
]
