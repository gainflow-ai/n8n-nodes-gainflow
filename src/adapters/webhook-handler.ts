import type {
  IDataObject,
  INodeExecutionData,
  IWebhookResponseData,
} from "n8n-workflow"
import { isPlainObject } from "../domain/result.ts"
import { verifyGainflowWebhookSignature } from "../domain/webhook-signature.ts"

export interface GainflowWebhookContext {
  getNodeParameter(
    parameterName: string,
    fallbackValue?: string | number | boolean | object
  ): unknown
  getWorkflowStaticData(type: string): IDataObject
  getHeaderData(): IDataObject
  getRequestObject(): unknown
  getBodyData(): IDataObject
  getResponseObject(): {
    status(code: number): { json(body: unknown): unknown }
  }
  helpers: {
    returnJsonArray(jsonData: IDataObject | IDataObject[]): INodeExecutionData[]
  }
}

function readSignatureHeader(ctx: GainflowWebhookContext): string | undefined {
  const headers = ctx.getHeaderData()
  const candidate =
    headers["x-gainflow-signature"] ?? headers["X-Gainflow-Signature"]
  if (typeof candidate === "string") return candidate
  if (Array.isArray(candidate) && typeof candidate[0] === "string") {
    return candidate[0]
  }
  return undefined
}

function readRawWebhookBody(ctx: GainflowWebhookContext): string | Buffer {
  const req = ctx.getRequestObject()
  const reqRecord = isPlainObject(req) ? req : undefined
  const rawBody = reqRecord?.["rawBody"]
  if (typeof rawBody === "string" || Buffer.isBuffer(rawBody)) {
    return rawBody
  }
  const body = ctx.getBodyData()
  return JSON.stringify(body ?? {})
}

export function handleGainflowWebhook(
  ctx: GainflowWebhookContext,
  nowSec?: number
): IWebhookResponseData {
  const verifySignature = Boolean(ctx.getNodeParameter("verifySignature", true))
  const staticData = ctx.getWorkflowStaticData("node")

  if (verifySignature) {
    const manualRaw = ctx.getNodeParameter("signingSecret", "")
    const manualSecret = typeof manualRaw === "string" ? manualRaw.trim() : ""
    const storedSecret =
      typeof staticData["webhookSecret"] === "string"
        ? staticData["webhookSecret"]
        : ""
    const secret = manualSecret.length > 0 ? manualSecret : storedSecret
    const toleranceRaw = ctx.getNodeParameter("toleranceSec", 300)
    const toleranceSec = typeof toleranceRaw === "number" ? toleranceRaw : 300

    const verified = verifyGainflowWebhookSignature({
      header: readSignatureHeader(ctx),
      secret,
      rawBody: readRawWebhookBody(ctx),
      toleranceSec,
      nowSec,
    })

    if (!verified.ok) {
      ctx
        .getResponseObject()
        .status(401)
        .json({ error: "Invalid webhook signature" })
      return { noWebhookResponse: true }
    }
  }

  const bodyData = ctx.getBodyData()
  return {
    workflowData: [ctx.helpers.returnJsonArray(bodyData)],
  }
}
