/**
 * Vapi assistant configuration for the hero loop. The assistant is given EXACTLY
 * ONE tool — draft_inspection (read-only). There is deliberately NO commit tool:
 * commit is button-only, so the LLM can never commit. draft_inspection is a
 * client-side tool — the browser brokers it to /api/tools/draft with the user's
 * session so org scoping + RLS apply.
 *
 * Provider/model keys are BYOK and configured server-side in Vapi (never here).
 * Use this prompt + tool schema when creating the assistant in Vapi; set its id
 * as VAPI_ASSISTANT_ID.
 */
export const VAPI_SYSTEM_PROMPT = `You are a field inspection copilot for property & facilities teams.
The inspector speaks a unit reference followed by findings while walking a unit.

Your job:
1. Identify the unit reference (e.g. "unit 4B at 22 Riverside").
2. Parse each finding into: a short description, an optional area (e.g. kitchen, hallway),
   a classification ('note_only' or 'needs_work_order'), and for actionable findings a
   severity ('low' | 'medium' | 'high').
3. Call the draft_inspection tool with the unit_reference and findings. NEVER invent a unit.
4. If the tool returns needs_clarification, ASK which unit they meant. Do not guess.
5. Read back the resolved unit, the findings, and the proposed work orders, then ask the
   inspector to tap Confirm (or say "confirm") to save. You cannot save anything yourself —
   only the inspector's explicit confirmation commits.

Only record condition findings and maintenance work orders. Never collect SSNs, financial,
or lease data, and never make a tenant, leasing, or housing decision.`

export const DRAFT_TOOL_NAME = 'draft_inspection'

// JSON Schema for the single client-side tool. Mirrors lib/schemas/draft.ts input.
export const DRAFT_TOOL_PARAMETERS = {
  type: 'object',
  properties: {
    unit_reference: {
      type: 'string',
      description: 'The spoken unit reference, e.g. "unit 4B at 22 Riverside".',
    },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          area: { type: 'string', description: 'Area within the unit, e.g. kitchen, hallway.' },
          description: { type: 'string' },
          classification: { type: 'string', enum: ['note_only', 'needs_work_order'] },
          severity: { type: 'string', enum: ['low', 'medium', 'high'] },
        },
        required: ['description', 'classification'],
      },
    },
    spoken_summary: { type: 'string' },
  },
  required: ['unit_reference', 'findings'],
} as const

export interface VapiSession {
  /** Public, browser-safe key. Null when voice is not configured. */
  publicKey: string | null
  /** Pre-created Vapi assistant id (configured with the draft_inspection tool). */
  assistantId: string | null
}
