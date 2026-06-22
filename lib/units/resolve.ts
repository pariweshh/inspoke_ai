import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'
import type { ResolvedUnit, UnitCandidate } from '@/lib/schemas/shared'

const MAX_CANDIDATES = 5
const UNIT_SCAN_LIMIT = 500
const LABEL_MATCH_WEIGHT = 10

interface RawUnitRow {
  id: string
  unit_label: string
  property: { id: string; name: string; address_line1: string | null; city: string | null } | null
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokenize(value: string): string[] {
  return normalize(value).split(' ').filter(Boolean)
}

interface ScoredUnit {
  unit: RawUnitRow
  labelMatch: boolean
  score: number
}

/**
 * Score a unit against the spoken reference. A label match (the unit_label
 * appears in the reference) is the strong signal; overlapping property/address
 * tokens break ties between units that share a label.
 */
function scoreUnit(reference: string, unit: RawUnitRow): ScoredUnit {
  const normalizedRef = normalize(reference)
  const refTokens = new Set(tokenize(reference))
  const normalizedLabel = normalize(unit.unit_label)
  const labelCompact = normalizedLabel.replace(/\s/g, '')

  const labelMatch =
    normalizedLabel.length > 0 &&
    (normalizedRef.includes(normalizedLabel) || refTokens.has(labelCompact))

  const propertyText = [unit.property?.name, unit.property?.address_line1, unit.property?.city]
    .filter(Boolean)
    .join(' ')
  const overlap = tokenize(propertyText).filter((token) => refTokens.has(token)).length

  return { unit, labelMatch, score: (labelMatch ? LABEL_MATCH_WEIGHT : 0) + overlap }
}

function toCandidate(unit: RawUnitRow): UnitCandidate {
  return {
    unit_id: unit.id,
    unit_label: unit.unit_label,
    property_id: unit.property?.id ?? '',
    property_name: unit.property?.name ?? '',
  }
}

export interface ResolveUnitResult {
  status: 'resolved' | 'needs_clarification'
  resolved?: ResolvedUnit
  candidates: UnitCandidate[]
}

/**
 * Resolves a spoken unit reference to a single unit WITHIN the caller's org.
 * RLS scopes the query to the org; we never accept an org id from input.
 * Returns `resolved` only on a single confident match; otherwise
 * `needs_clarification` with candidates so the assistant asks (never guesses).
 */
export async function resolveUnit(
  supabase: SupabaseClient<Database>,
  unitReference: string,
): Promise<ResolveUnitResult> {
  const { data, error } = await supabase
    .from('units')
    .select('id, unit_label, property:properties(id, name, address_line1, city)')
    .limit(UNIT_SCAN_LIMIT)

  if (error) {
    throw new Error(`Unit lookup failed: ${error.message}`)
  }

  // The embedded to-one relation is typed loosely by supabase-js; normalize it.
  const rows = (data ?? []) as unknown as RawUnitRow[]
  const scored = rows
    .map((unit) => scoreUnit(unitReference, unit))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)

  const labelMatches = scored.filter((entry) => entry.labelMatch)
  const isUniqueLabelMatch = labelMatches.length === 1
  const isClearWinner = labelMatches.length > 1 && labelMatches[0].score > labelMatches[1].score

  if (isUniqueLabelMatch || isClearWinner) {
    return {
      status: 'resolved',
      resolved: toCandidate(labelMatches[0].unit),
      candidates: [],
    }
  }

  const pool = labelMatches.length > 0 ? labelMatches : scored
  return {
    status: 'needs_clarification',
    candidates: pool.slice(0, MAX_CANDIDATES).map((entry) => toCandidate(entry.unit)),
  }
}

/**
 * Deterministic resolution for the trusted UI unit picker. Looks up a unit by
 * its exact id on the caller's RLS-scoped client — a foreign/unknown id returns
 * nothing, so it can never resolve another org's unit. The model/voice path
 * never calls this (it supplies a spoken unit_reference, not a unit_id).
 */
export async function resolveUnitById(
  supabase: SupabaseClient<Database>,
  unitId: string,
): Promise<ResolveUnitResult> {
  const { data, error } = await supabase
    .from('units')
    .select('id, unit_label, property:properties(id, name, address_line1, city)')
    .eq('id', unitId)
    .maybeSingle()
  if (error) throw new Error(`Unit lookup failed: ${error.message}`)
  if (!data) return { status: 'needs_clarification', candidates: [] }

  const unit = data as unknown as RawUnitRow
  return { status: 'resolved', resolved: toCandidate(unit), candidates: [] }
}
