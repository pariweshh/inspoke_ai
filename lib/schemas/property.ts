import { z } from 'zod'

/**
 * Property create/edit input. Validated server-side in the route handler before
 * any write. `organization_id` is NEVER part of this schema — it is derived from
 * the server session and set on insert. Only `name` is required; address fields
 * are optional and stored as null when blank.
 */

export const MAX_PROPERTY_NAME_LEN = 200
export const MAX_ADDRESS_LEN = 200
export const MAX_CITY_LEN = 120
export const MAX_STATE_LEN = 120
export const MAX_POSTAL_LEN = 32

// Optional free-text field: trims, length-caps, and treats blank as "not set".
const optionalText = (max: number) => z.string().trim().max(max).optional()

export const propertyCreateInput = z.object({
  name: z.string().trim().min(1).max(MAX_PROPERTY_NAME_LEN),
  address_line1: optionalText(MAX_ADDRESS_LEN),
  city: optionalText(MAX_CITY_LEN),
  state: optionalText(MAX_STATE_LEN),
  postal_code: optionalText(MAX_POSTAL_LEN),
})
export type PropertyCreateInput = z.infer<typeof propertyCreateInput>

// Edit replaces the same editable fields; org/id are server-controlled.
export const propertyUpdateInput = propertyCreateInput
export type PropertyUpdateInput = z.infer<typeof propertyUpdateInput>
