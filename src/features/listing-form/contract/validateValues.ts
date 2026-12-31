import contract from './form-contracts.json'
import { isAddress } from '../../../utils/isAddress'
import { getMaxListingYear } from '../../../utils/listingYear'

/**
 * The add forms' validator. It runs the server's form contract (form-contracts.json, copied from
 * apps/api/contract-fixtures, and compared with it in CI): the limits of each field, then the rules
 * that depend on more than one value. backend-form-examples.json holds it to the server's answers.
 */

export type FieldErrorCode =
  | 'REQUIRED'
  | 'INVALID_FORMAT'
  | 'TOO_SHORT'
  | 'TOO_LONG'
  | 'OUT_OF_RANGE'
  | 'INVALID_CHOICE'

export interface FieldError {
  field: string
  code: FieldErrorCode
}

export type FormSection = keyof typeof contract
export type FormValues = Readonly<Record<string, unknown>>

interface Condition {
  field: string
  oneOf?: string[]
  noneOf?: string[]
  isOn?: boolean
}

export interface FieldLimits {
  type: 'text' | 'integer' | 'number' | 'boolean' | 'choice' | 'date'
  list?: boolean
  required?: boolean
  when?: Condition
  values?: string[]
  min?: number
  max?: number
  positive?: boolean
  maxNextYear?: boolean
  minLength?: number
  maxLength?: number
  minItems?: number
  maxItems?: number
  /** The longest a typed entry of a list may be, where the list also holds uploaded pictures. */
  typedMaxLength?: number
  pattern?: string
  /** A file in our storage. The server checks that once the file is uploaded. */
  uploaded?: boolean
}

interface FormRule {
  field: string
  when?: Condition[]
  check: { kind: string; length?: number; fields?: string[]; flag?: string; other?: string }
  code: FieldErrorCode
}

interface SectionContract {
  fields: Record<string, FieldLimits>
  rules: FormRule[]
}

export const FORM_CONTRACT = contract as unknown as Readonly<Record<FormSection, SectionContract>>

const isSent = (value: unknown): boolean => value !== undefined && value !== null
const isBlank = (value: unknown): boolean => !isSent(value) || (typeof value === 'string' && value.trim() === '')
const isPositive = (value: unknown): boolean => Number(value ?? 0) > 0

function holds(condition: Condition, values: FormValues): boolean {
  const value = values[condition.field]
  if (condition.isOn) return value === true
  const isListed = typeof value === 'string' && (condition.oneOf ?? condition.noneOf ?? []).includes(value)
  return condition.oneOf ? isListed : !isListed
}

const HAS_TYPE: Record<FieldLimits['type'], (value: unknown) => boolean> = {
  text: (value) => typeof value === 'string',
  choice: (value) => typeof value === 'string',
  date: (value) => typeof value === 'string' && !Number.isNaN(Date.parse(value)),
  integer: (value) => Number.isInteger(value),
  number: (value) => Number.isFinite(value),
  boolean: (value) => typeof value === 'boolean',
}

function textError(limits: FieldLimits, text: string): FieldErrorCode | null {
  if (limits.pattern && !new RegExp(limits.pattern).test(text)) return 'INVALID_FORMAT'
  if (limits.values && !limits.values.includes(text)) return 'INVALID_CHOICE'
  // Counted by character, as the server counts, not by UTF-16 unit.
  const length = [...text].length
  if (limits.minLength !== undefined && length < limits.minLength) return 'TOO_SHORT'
  if (limits.maxLength !== undefined && length > limits.maxLength) return 'TOO_LONG'
  if (limits.typedMaxLength !== undefined && length > limits.typedMaxLength && !isAddress(text)) return 'TOO_LONG'
  return null
}

function isOutOfRange({ min, max, positive, maxNextYear }: FieldLimits, value: number): boolean {
  return (
    (min !== undefined && value < min) ||
    (max !== undefined && value > max) ||
    (positive === true && value <= 0) ||
    (maxNextYear === true && value > getMaxListingYear())
  )
}

function itemError(limits: FieldLimits, value: unknown): FieldErrorCode | null {
  if (!HAS_TYPE[limits.type](value)) return 'INVALID_FORMAT'
  if (typeof value === 'string') return textError(limits, value)
  return typeof value === 'number' && isOutOfRange(limits, value) ? 'OUT_OF_RANGE' : null
}

function listError(limits: FieldLimits, value: unknown): FieldErrorCode | null {
  if (!Array.isArray(value)) return 'INVALID_FORMAT'
  if (limits.minItems !== undefined && value.length < limits.minItems) return 'TOO_SHORT'
  if (limits.maxItems !== undefined && value.length > limits.maxItems) return 'TOO_LONG'
  // Before the upload an uploaded file is still a local one, so only the count can be checked.
  if (limits.uploaded) return null
  return value.map((item) => itemError(limits, item)).find((code) => code !== null) ?? null
}

function fieldError(limits: FieldLimits, value: unknown, values: FormValues): FieldErrorCode | null {
  if (limits.when && !holds(limits.when, values)) return null
  if (isBlank(value)) return limits.required ? 'REQUIRED' : null
  if (limits.list) return listError(limits, value)
  return limits.uploaded ? null : itemError(limits, value)
}

type Check = (field: string, check: FormRule['check'], values: FormValues) => boolean

export const RULE_CHECKS: Readonly<Record<string, Check>> = {
  positive: (field, _check, values) => isPositive(values[field]),
  filled: (field, _check, values) => {
    const value = values[field]
    return Array.isArray(value) ? value.length > 0 : !isBlank(value)
  },
  minText: (field, { length = 0 }, values) => {
    const value = values[field]
    return typeof value === 'string' && value.trim().length >= length
  },
  anyPositive: (_field, { fields = [] }, values) => fields.some((name) => isPositive(values[name])),
  positiveUnless: (field, { flag = '' }, values) => isPositive(values[field]) || values[flag] === true,
  notBelow: (field, { other = '' }, values) =>
    !isSent(values[field]) || !isSent(values[other]) || Number(values[field]) >= Number(values[other]),
  off: (field, _check, values) => values[field] !== true,
}

/** Every field's own errors, then the broken rules of the fields that have none. */
export function validateValues(section: FormSection, values: FormValues): FieldError[] {
  const { fields, rules } = FORM_CONTRACT[section]
  const errors: FieldError[] = []
  for (const [field, limits] of Object.entries(fields)) {
    const code = fieldError(limits, values[field], values)
    if (code) errors.push({ field, code })
  }
  const failed = new Set(errors.map((error) => error.field))
  const broken = rules.filter(
    (rule) =>
      !failed.has(rule.field) &&
      (rule.when ?? []).every((condition) => holds(condition, values)) &&
      !RULE_CHECKS[rule.check.kind](rule.field, rule.check, values),
  )
  return [...errors, ...broken.map(({ field, code }) => ({ field, code }))]
}
