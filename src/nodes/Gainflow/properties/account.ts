import type { INodeProperties } from "n8n-workflow"

export const accountOperations: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: { show: { resource: ["account"] } },
    options: [
      {
        name: "Get Balance",
        value: "getBalance",
        description:
          "Returns your credit balance, reserved credits and plan. Use it to check credits before a large job",
        action: "Get the credit balance",
      },
    ],
    default: "getBalance",
  },
]
