import {
  type IHookFunctions,
  type INodeType,
  type INodeTypeDescription,
  type IWebhookFunctions,
  type IWebhookResponseData,
  NodeConnectionTypes,
  NodeOperationError,
} from "n8n-workflow"
import { createN8nHttpPort } from "../../adapters/http-port.ts"
import { handleGainflowWebhook } from "../../adapters/webhook-handler.ts"
import {
  checkGainflowWebhookExists,
  createGainflowWebhook,
  deleteGainflowWebhook,
  hasGainflowCredentials,
} from "../../adapters/webhook-registration.ts"
import { gainflowTriggerProperties } from "./properties.ts"

function readConfiguredEvents(ctx: IHookFunctions): string[] {
  const raw = ctx.getNodeParameter("events", ["monitor.changed"])
  if (!Array.isArray(raw)) return ["monitor.changed"]
  const events = raw.filter(
    (v): v is string => typeof v === "string" && v.trim().length > 0
  )
  return events.length > 0 ? events : ["monitor.changed"]
}

export class GainflowTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: "Gainflow Trigger",
    name: "gainflowTrigger",
    icon: {
      light: "file:gainflow.svg",
      dark: "file:gainflow.dark.svg",
    },
    group: ["trigger"],
    version: 1,
    subtitle: '={{$parameter["events"].join(", ")}}',
    description:
      "Receive HMAC-SHA256 verified Gainflow webhook events for monitors, batches, and crawls.",
    defaults: {
      name: "Gainflow Trigger",
    },
    inputs: [],
    outputs: [NodeConnectionTypes.Main],
    credentials: [
      {
        name: "gainflowApi",
        required: false,
      },
    ],
    webhooks: [
      {
        name: "default",
        httpMethod: "POST",
        responseMode: "onReceived",
        path: "webhook",
      },
    ],
    properties: gainflowTriggerProperties,
  }

  webhookMethods = {
    default: {
      async checkExists(this: IHookFunctions): Promise<boolean> {
        if (!(await hasGainflowCredentials(this))) return true
        const port = createN8nHttpPort(this)
        const staticData = this.getWorkflowStaticData("node")
        const webhookUrl = this.getNodeWebhookUrl("default")
        const result = await checkGainflowWebhookExists({
          port,
          staticData,
          webhookUrl,
          configuredEvents: readConfiguredEvents(this),
        })
        if (!result.ok) {
          throw new NodeOperationError(
            this.getNode(),
            result.error.detail || result.error.title
          )
        }
        return result.value
      },

      async create(this: IHookFunctions): Promise<boolean> {
        if (!(await hasGainflowCredentials(this))) return true
        const webhookUrl = this.getNodeWebhookUrl("default")
        if (!webhookUrl) {
          throw new NodeOperationError(
            this.getNode(),
            "Unable to determine webhook URL."
          )
        }
        const port = createN8nHttpPort(this)
        const staticData = this.getWorkflowStaticData("node")
        const result = await createGainflowWebhook({
          port,
          staticData,
          webhookUrl,
          events: readConfiguredEvents(this),
        })
        if (!result.ok) {
          throw new NodeOperationError(
            this.getNode(),
            result.error.detail || result.error.title
          )
        }
        return true
      },

      async delete(this: IHookFunctions): Promise<boolean> {
        if (!(await hasGainflowCredentials(this))) return true
        const port = createN8nHttpPort(this)
        const staticData = this.getWorkflowStaticData("node")
        const result = await deleteGainflowWebhook({ port, staticData })
        if (!result.ok) {
          throw new NodeOperationError(
            this.getNode(),
            result.error.detail || result.error.title
          )
        }
        return true
      },
    },
  }

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    return handleGainflowWebhook(this)
  }
}
