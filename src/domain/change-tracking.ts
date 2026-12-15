import {
  err,
  type GainflowNodeError,
  type JsonObject,
  ok,
  type Result,
  validationError,
} from "./result.ts"

const TAG = /^[A-Za-z0-9._:-]{1,64}$/

/** The node's two fields for comparing a page with the last read of it. */
export interface ChangeTrackingInput {
  readonly changeTracking?: boolean | undefined
  readonly changeTrackingTag?: string | undefined
}

/** `change_tracking` for the request body; nothing while the switch is off,
 *  so a workflow saved before it existed sends what it always sent. */
export function parseChangeTracking(
  input: ChangeTrackingInput
): Result<JsonObject, GainflowNodeError> {
  if (input.changeTracking !== true) return ok({})
  const tag = input.changeTrackingTag?.trim() ?? ""
  if (tag.length === 0) return ok({ change_tracking: true })
  if (!TAG.test(tag)) {
    return err(
      validationError(
        "History Tag takes up to 64 letters, digits and the characters . _ : -"
      )
    )
  }
  return ok({ change_tracking: { tag } })
}
