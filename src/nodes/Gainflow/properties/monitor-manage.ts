import type { INodeProperties } from "n8n-workflow"
import { pagingFields, showFor } from "./shared-fields.ts"

/** Fields of the monitor operations that act on an existing monitor. */
export const monitorManageFields: INodeProperties[] = [
  {
    displayName: "Monitor ID",
    name: "monitorId",
    type: "string",
    required: true,
    default: "",
    placeholder: "00000000-0000-4000-8000-000000000000",
    displayOptions: showFor("monitor", "get", "delete", "run", "events"),
    description: "ID of the monitor. Use Get Many to find it.",
  },
  ...pagingFields("monitor", "list", "events"),
]
