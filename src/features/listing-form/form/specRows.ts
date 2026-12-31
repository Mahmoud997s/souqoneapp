import { formatNumberWestern, parsePriceAmount } from '../../../utils/numberFormat'
import { formatRtlUnit } from '../../../utils/wizardHelpers'
import { isShown } from './fields'
import type { Field, FormStep, FormValues, SpecRow, ValueField } from './types'

const amount = (value: unknown) => formatNumberWestern(parsePriceAmount(String(value)))

/** A typed number with its unit; a Latin unit is kept after it in a right to left line. */
function measure(field: Extract<ValueField, { kind: 'number' }>, value: unknown): string {
  let number = String(value)
  if (field.decimal) number = amount(value)
  else if (field.isGrouped) number = Number(value).toLocaleString('en-US')
  return /[a-z]/i.test(field.unit) ? formatRtlUnit(number, field.unit) : `${number} ${field.unit}`
}

type Options = readonly { value: string; label: string }[]

const labelOf = (options: Options, value: unknown) =>
  options.find((option) => option.value === value)?.label ?? String(value)

const labelsOf = (options: Options, values: unknown) =>
  (values as string[]).map((value) => labelOf(options, value)).join('، ')

/** What a field's value reads as; empty when it holds nothing. */
function textOf(field: ValueField, value: unknown): string {
  if (field.kind === 'switch') return value ? 'نعم' : 'لا'
  if (field.kind === 'price') return value ? `${amount(value)} ر.ع` : 'على الاتفاق'
  if (value === undefined || value === null || value === '') return ''
  switch (field.kind) {
    case 'cards':
    case 'segmented':
      return labelOf(field.options, value)
    case 'tiles':
      return field.isMany ? labelsOf(field.options, value) : labelOf(field.options, value)
    case 'swatches':
      return labelOf(field.more, value)
    case 'chips':
      return labelsOf(field.options, value)
    case 'number':
      return measure(field, value)
    default:
      return String(value)
  }
}

const isLong = (field: ValueField) =>
  field.kind === 'chips' || (field.kind === 'tiles' && Boolean(field.isMany)) || (field.kind === 'text' && Boolean(field.multiline))

function rowsOf(field: Field, values: FormValues): readonly SpecRow[] {
  if (!isShown(field, values)) return []
  if (field.kind === 'own') return field.rows?.(values) ?? []
  if (field.isLeftOutOfReview) return []
  const value = textOf(field, (values as Record<string, unknown>)[field.name])
  return value ? [{ label: field.label, value, isWide: isLong(field) }] : []
}

/** A section's facts, read from the same definition that draws its fields. */
export function specRows(step: FormStep, values: FormValues): SpecRow[] {
  return step.blocks.flatMap((block) => {
    if (!isShown(block, values)) return []
    return block.kind === 'card' ? block.fields.flatMap((field) => rowsOf(field, values)) : [...rowsOf(block, values)]
  })
}
