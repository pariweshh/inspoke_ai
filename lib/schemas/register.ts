import { z } from 'zod'

/**
 * Self-serve signup input. Validated server-side in the register route before
 * any auth user or organization is created. It's a plain web form (not a
 * transcript/model surface), but we still fail fast on bad input.
 */
export const MIN_PASSWORD_LEN = 8
export const MAX_PASSWORD_LEN = 72 // bcrypt's practical byte ceiling
export const MAX_EMAIL_LEN = 254

export const registerInput = z.object({
  email: z.email().max(MAX_EMAIL_LEN),
  password: z.string().min(MIN_PASSWORD_LEN).max(MAX_PASSWORD_LEN),
})
export type RegisterInput = z.infer<typeof registerInput>
