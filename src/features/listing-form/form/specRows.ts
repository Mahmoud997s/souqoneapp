import { formatNumberWestern, parsePriceAmount } from '../../../utils/numberFormat'
import { formatRtlUnit } from '../../../utils/wizardHelpers'
import { isShown } from './fields'
import type { Field, FormStep, FormValues, SpecRow, ValueField } from './types'

const amount = (value: unknown) => formatNumberWestern(parsePriceAmount(String(value)))

const withUnit = (number: string, unit: string) => {
  if (!unit) return number
  // A Latin unit is kept after its number in a right to left line.
  return /[a-z]/i.test(unit) ? formatRtlUnit(number, unit) : `${number} ${unit}`
}

/** A typed number with its unit. */
function measure(field: Extract<ValueField, { kind: 'number' }>, value: unknown): string {
  let number = String(value)
  if (field.decimal) number = amount(value)
  else if (field.isGrouped) number = Number(value).toLocaleString('en-US')
  return withUnit(number, field.review?.unit ?? field.unit)
}

const labelOf = (options: readonly { value: string; label: string }[], value: unknown) =>
  options.find((option) => option.value === value)?.label ?? String(value)

/** What a field's value reads as; empty when it holds nothing. */
function textOf(field: ValueField, value: unknown): string {
  if (field.kind === 'switch') return value ? (field.review?.on ?? 'نعم') : (field.review?.off ?? 'لا')
  if (field.kind === 'price') return value ? withUnit(amount(value), field.review?.unit ?? 'ر.ع') : (field.review?.empty ?? 'على الاتفاق')
  if (value === undefined || value === null || value === '') return ''
  switch (field.kind) {
    case 'cards':
    case 'rows':
    case 'segmented':
    case 'pills':
    case 'tiles':
      return labelOf(field.options, value)
    case 'swatches':
      return labelOf(field.more, value)
    case 'chips':
      return (value as string[]).map((item) => labelOf(field.options, item)).join('، ')
    case 'number':
      return measure(field, value)
    default:
      return String(value)
  }
}

const isLong = (field: ValueField) => field.kind === 'chips' || (field.kind === 'text' && Boolean(field.multiline))

function rowsOf(field: Field, values: FormValues): readonly SpecRow[] {
  if (!isShown(field, values)) return []
  if (field.kind === 'own') return field.rows?.(values) ?? []
  if (field.isLeftOutOfReview) return []
  const text = textOf(field, (values as Record<string, unknown>)[field.name])
  const { label = field.label, prefix = '', suffix = '', joiner, isWide = isLong(field) } = field.review ?? {}
  return [{ label, value: text && `${prefix}${text}${suffix}`, isWide, joiner }]
}

/** Rows under one label become one; a row left with nothing says so. */
function merged(rows: readonly SpecRow[]): SpecRow[] {
  const byLabel = new Map<string, SpecRow>()
  for (const row of rows) {
    const same = byLabel.get(row.label)
    const value = [same?.value, row.value].filter(Boolean).join(row.joiner ?? '، ')
    byLabel.set(row.label, { ...row, ...same, value })
  }
  return [...byLabel.values()].map((row) => ({ ...row, value: row.value || 'غير محدد' }))
}

/** A section's facts, read from the same definition that draws its fields. */
export function specRows(step: FormStep, values: FormValues): SpecRow[] {
  return merged(
    step.blocks.flatMap((block) => {
      if (!isShown(block, values)) return []
      return block.kind === 'card' ? block.fields.flatMap((field) => rowsOf(field, values)) : [...rowsOf(block, values)]
    }),
  )
}
