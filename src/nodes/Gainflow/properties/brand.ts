import type { INodeProperties } from "n8n-workflow"
import { showFor } from "./shared-fields.ts"

const showSingle = showFor("brand", "lookup", "kybAudit")
const showBatch = showFor("brand", "batchLookup")
const showAll = { show: { resource: ["brand"] } }

export const brandOperations: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: showAll,
    options: [
      {
        name: "Batch Lookup",
        value: "batchLookup",
        description:
          "Returns brand profiles for up to 25 domains in one call. Use it to enrich a list of companies",
        action: "Look up brands in a batch",
      },
      {
        name: "Brand & Styleguide Lookup",
        value: "lookup",
        description:
          "Returns a brand's logos, colors, fonts and DESIGN.md for a domain, URL or work email",
        action: "Look up brand and styleguide",
      },
      {
        name: "Merchant KYB / MCC Audit",
        value: "kybAudit",
        description:
          "Returns KYB, MCC, NAICS and PKD codes and compliance signals for a company website",
        action: "Audit merchant KYB and MCC",
      },
    ],
    default: "lookup",
  },
]

export const brandFields: INodeProperties[] = [
  {
    displayName: "Domain",
    name: "domain",
    type: "string",
    default: "",
    placeholder: "stripe.com",
    displayOptions: showSingle,
    description:
      "Public brand domain (e.g. stripe.com). Provide a domain, URL or work email.",
  },
  {
    displayName: "URL",
    name: "url",
    type: "string",
    default: "",
    placeholder: "https://stripe.com",
    displayOptions: showSingle,
    description: "Optional full URL when domain is omitted.",
  },
  {
    displayName: "Work Email",
    name: "email",
    type: "string",
    placeholder: "name@email.com",
    default: "",
    displayOptions: showSingle,
    description:
      "Optional work email address; the brand is looked up by its domain. Free webmail addresses are rejected. Used only when domain and URL are empty.",
  },
  {
    displayName: "Domains",
    name: "domains",
    type: "string",
    typeOptions: { rows: 4 },
    required: true,
    default: "",
    placeholder: "stripe.com\nlinear.app",
    displayOptions: showBatch,
    description:
      "Public brand domains, one per line or comma-separated (up to 25).",
  },
  {
    displayName: "Include",
    name: "include",
    type: "multiOptions",
    displayOptions: showFor("brand", "lookup", "batchLookup"),
    options: [
      { name: "KYB Audit", value: "kyb" },
      { name: "Styleguide", value: "styleguide" },
    ],
    default: ["styleguide"],
    description: "Data sections to include in the brand lookup response.",
  },
  {
    displayName: "Output Format",
    name: "format",
    type: "options",
    displayOptions: {
      show: {
        resource: ["brand"],
        operation: ["lookup"],
      },
    },
    options: [
      { name: "DESIGN.md (Markdown)", value: "design_md" },
      { name: "JSON", value: "json" },
    ],
    default: "json",
    description: "Return structured JSON or a ready-to-use DESIGN.md document.",
  },
  {
    displayName: "Include Styleguide",
    name: "includeStyleguide",
    type: "boolean",
    default: false,
    displayOptions: {
      show: {
        resource: ["brand"],
        operation: ["kybAudit"],
      },
    },
    description:
      "Whether to also include brand styleguide tokens alongside KYB data.",
  },
  {
    displayName: "Country",
    name: "country",
    type: "string",
    default: "",
    placeholder: "US",
    displayOptions: showAll,
    description: "Optional ISO-3166-1 alpha-2 country code.",
  },
  {
    displayName: "Max Cache Age (Seconds)",
    name: "maxAgeSec",
    type: "number",
    typeOptions: { minValue: 0, maxValue: 2592000 },
    default: 86400,
    displayOptions: showAll,
    description:
      "Maximum cached response age in seconds (0 always looks the brand up again).",
  },
  {
    displayName: "Refresh",
    name: "refresh",
    type: "boolean",
    default: false,
    displayOptions: showAll,
    description:
      "Whether to ignore cached brand data and look the brand up again.",
  },
  {
    displayName: "Zero Data Retention (ZDR)",
    name: "zdr",
    type: "boolean",
    default: false,
    displayOptions: showAll,
    description:
      "Whether to skip persisting request payloads and caches. Requires Scale or Enterprise plan (or always-on ZDR).",
  },
]
