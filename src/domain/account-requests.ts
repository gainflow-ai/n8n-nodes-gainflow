import type { HttpOperationRequest } from "./request-validators.ts"
import { ok, type Result } from "./result.ts"

export function buildAccountBalanceRequest(): Result<
  HttpOperationRequest,
  never
> {
  return ok({ method: "GET", path: "/v1/account/balance" })
}
