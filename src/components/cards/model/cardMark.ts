import { getSectionConditionLabel, type ConditionSection } from '../../../constants/conditions'

const CONDITION_KINDS = ['NEW', 'LIKE_NEW', 'REFURBISHED', 'USED'] as const

/** Every mark a photo can carry, most important first. A card draws one. */
const MARK_ORDER = [
  'WANTED',
  'RENTAL',
  'CONTRACT',
  'DRIVER',
  'MOBILE',
  'ORIGINAL',
  'OPEN',
  ...CONDITION_KINDS,
] as const

type CardMarkKind = (typeof MARK_ORDER)[number]

/** The marks a listing could carry, by kind, each with the words it would show. */
export type CardMarks = Partial<Record<CardMarkKind, string>>

export const RENTAL = 'RENTAL'
export const SALE = 'SALE'
const WANTED = 'WANTED'
export const WANTED_MARK = 'مطلوب'

/** What the owner does with the listing: looks for one, or rents one out. A plain sale has no mark. */
export function dealMarks(dealType: string | undefined): CardMarks {
  if (dealType === WANTED) return { WANTED: WANTED_MARK }
  if (dealType === RENTAL) return { RENTAL: 'إيجار' }
  return {}
}

/** The condition in the section's own short words. A condition outside the four has no mark. */
export function conditionMarks(section: ConditionSection, condition: string | undefined): CardMarks {
  const kind = CONDITION_KINDS.find((known) => known === condition)
  return kind ? { [kind]: getSectionConditionLabel(section, kind) } : {}
}

/** The words of the most important mark, or null for a listing with none. */
export function pickMark(marks: CardMarks): string | null {
  const kind = MARK_ORDER.find((candidate) => marks[candidate])
  return (kind && marks[kind]) || null
}
