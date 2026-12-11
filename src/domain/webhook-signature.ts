import { createHmac, timingSafeEqual } from "node:crypto"
import {
  ErrorCode,
  err,
  type GainflowNodeError,
  ok,
  type Result,
} from "./result.ts"

export interface ParsedSignatureHeader {
  readonly timestampSec: number
  readonly signatures: readonly string[]
}

export interface VerifyWebhookSignatureInput {
  readonly header: string | undefined
  readonly secret: string
  readonly rawBody: string | Buffer
  readonly toleranceSec?: number | undefined
  readonly nowSec?: number | undefined
}

const HEX_SHA256_RE = /^[a-f0-9]{64}$/i

function unauthorizedError(detail: string): GainflowNodeError {
  return {
    code: ErrorCode.Unauthorized,
    status: 401,
    title: "Invalid webhook signature",
    detail,
    requestId: "",
  }
}

export function parseSignatureHeader(
  header: string | undefined
): ParsedSignatureHeader | null {
  if (!header || header.trim().length === 0) return null
  let timestampSec: number | undefined
  const signatures: string[] = []

  for (const rawPart of header.split(",")) {
    const eqIndex = rawPart.indexOf("=")
    if (eqIndex <= 0) continue
    const key = rawPart.slice(0, eqIndex).trim()
    const val = rawPart.slice(eqIndex + 1).trim()
    if (key === "t") {
      if (!/^\d+$/.test(val)) return null
      const parsed = Number.parseInt(val, 10)
      if (!Number.isSafeInteger(parsed) || parsed <= 0) return null
      timestampSec = parsed
    } else if (key === "v1" && HEX_SHA256_RE.test(val)) {
      signatures.push(val.toLowerCase())
    }
  }

  if (timestampSec === undefined || signatures.length === 0) return null
  return { timestampSec, signatures }
}

/**
 * Computes Gainflow's `t=<ts>,v1=<hex>` signature using the full signing secret
 * (keeping any `whsec_` prefix intact, matching `signWebhookPayload`).
 */
export function computeGainflowSignature(
  secret: string,
  timestampSec: number,
  rawBody: string | Buffer
): string {
  return createHmac("sha256", secret)
    .update(`${String(timestampSec)}.`)
    .update(rawBody)
    .digest("hex")
}

export function verifyGainflowWebhookSignature(
  input: VerifyWebhookSignatureInput
): Result<{ readonly timestampSec: number }, GainflowNodeError> {
  if (input.secret.trim().length === 0) {
    return err(unauthorizedError("Webhook signing secret is not configured."))
  }

  const parsed = parseSignatureHeader(input.header)
  if (!parsed) {
    return err(
      unauthorizedError("Missing or malformed X-Gainflow-Signature header.")
    )
  }

  const toleranceSec = input.toleranceSec ?? 300
  if (toleranceSec < 0 || !Number.isFinite(toleranceSec)) {
    return err(unauthorizedError("Invalid signature tolerance configuration."))
  }

  const nowSec = input.nowSec ?? Math.floor(Date.now() / 1000)
  if (Math.abs(nowSec - parsed.timestampSec) > toleranceSec) {
    return err(
      unauthorizedError("Webhook signature timestamp is outside tolerance.")
    )
  }

  const expectedHex = computeGainflowSignature(
    input.secret,
    parsed.timestampSec,
    input.rawBody
  )
  const expectedBuf = Buffer.from(expectedHex, "hex")

  for (const candidateHex of parsed.signatures) {
    const candidateBuf = Buffer.from(candidateHex, "hex")
    if (
      candidateBuf.length === expectedBuf.length &&
      timingSafeEqual(expectedBuf, candidateBuf)
    ) {
      return ok({ timestampSec: parsed.timestampSec })
    }
  }

  return err(unauthorizedError("Webhook signature digest mismatch."))
}
