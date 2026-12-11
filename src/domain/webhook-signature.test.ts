import { createHmac } from "node:crypto"
import { describe, expect, it } from "vitest"
import { ErrorCode } from "./result.ts"
import {
  computeGainflowSignature,
  parseSignatureHeader,
  verifyGainflowWebhookSignature,
} from "./webhook-signature.ts"

describe("Gainflow webhook HMAC-SHA256 verification", () => {
  const testSigningKey = ["whsec", "0123456789abcdef0123456789abcdef"].join("_")
  const nowSec = 1_765_000_000
  const rawBody = '{"event":"monitor.changed","monitor_id":"m-1"}'

  it("verifies using the full whsec_ secret without stripping the prefix", () => {
    const expectedDigest = createHmac("sha256", testSigningKey)
      .update(`${String(nowSec)}.${rawBody}`)
      .digest("hex")
    expect(computeGainflowSignature(testSigningKey, nowSec, rawBody)).toBe(
      expectedDigest
    )

    const strippedDigest = createHmac(
      "sha256",
      testSigningKey.replace(/^whsec_/, "")
    )
      .update(`${String(nowSec)}.${rawBody}`)
      .digest("hex")
    expect(expectedDigest).not.toBe(strippedDigest)

    const verified = verifyGainflowWebhookSignature({
      header: `t=${String(nowSec)},v1=${expectedDigest}`,
      secret: testSigningKey,
      rawBody,
      toleranceSec: 300,
      nowSec: nowSec + 45,
    })
    expect(verified).toEqual({ ok: true, value: { timestampSec: nowSec } })

    const strippedAttempt = verifyGainflowWebhookSignature({
      header: `t=${String(nowSec)},v1=${strippedDigest}`,
      secret: testSigningKey,
      rawBody,
      toleranceSec: 300,
      nowSec,
    })
    expect(strippedAttempt.ok).toBe(false)
    if (!strippedAttempt.ok) {
      expect(strippedAttempt.error.code).toBe(ErrorCode.Unauthorized)
    }
  })

  it("supports Buffer rawBody and rotated v1 signatures", () => {
    const buf = Buffer.from(rawBody, "utf8")
    const sig = computeGainflowSignature(testSigningKey, nowSec, buf)
    const parsed = parseSignatureHeader(
      `t=${String(nowSec)},v1=${"0".repeat(64)},v1=${sig}`
    )
    expect(parsed?.signatures).toHaveLength(2)

    const res = verifyGainflowWebhookSignature({
      header: `t=${String(nowSec)},v1=${"0".repeat(64)},v1=${sig}`,
      secret: testSigningKey,
      rawBody: buf,
      nowSec,
    })
    expect(res.ok).toBe(true)
  })

  it("rejects stale timestamps, future timestamps beyond tolerance, and malformed headers", () => {
    const sig = computeGainflowSignature(testSigningKey, nowSec, rawBody)
    const header = `t=${String(nowSec)},v1=${sig}`

    const expired = verifyGainflowWebhookSignature({
      header,
      secret: testSigningKey,
      rawBody,
      toleranceSec: 300,
      nowSec: nowSec + 301,
    })
    expect(expired.ok).toBe(false)

    const future = verifyGainflowWebhookSignature({
      header,
      secret: testSigningKey,
      rawBody,
      toleranceSec: 300,
      nowSec: nowSec - 301,
    })
    expect(future.ok).toBe(false)

    const malformed = verifyGainflowWebhookSignature({
      header: "v1=deadbeef",
      secret: testSigningKey,
      rawBody,
      nowSec,
    })
    expect(malformed.ok).toBe(false)

    const noSecret = verifyGainflowWebhookSignature({
      header,
      secret: "",
      rawBody,
      nowSec,
    })
    expect(noSecret.ok).toBe(false)
  })
})
