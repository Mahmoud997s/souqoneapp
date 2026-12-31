import examplesFile from './backend-form-examples.json'
import {
  FORM_CONTRACT,
  RULE_CHECKS,
  validateValues,
  type FieldError,
  type FormSection,
} from '../../features/listing-form/contract/validateValues'
import { MIN_LISTING_YEAR_BY_SECTION } from '../../utils/listingYear'

/**
 * backend-form-examples.json is the server's own list of values and the errors they get (a copy of
 * apps/api/contract-fixtures/form-examples.json, compared with it in CI). The server's spec runs
 * the same file, so a listed case cannot get two answers.
 */
const { bases, examples } = examplesFile as unknown as {
  bases: Record<string, { form: FormSection; values: Record<string, unknown> }>
  examples: {
    name: string
    base: string
    change?: Record<string, unknown>
    without?: string[]
    errors: FieldError[]
  }[]
}

describe('form contract', () => {
  it.each(examples)('$name', ({ base, change, without = [], errors }) => {
    const values: Record<string, unknown> = { ...bases[base].values, ...change }
    for (const field of without) delete values[field]

    expect(validateValues(bases[base].form, values)).toEqual(errors)
  })

  // The year pickers and the messages read the options contract, the validator reads this one.
  it.each([
    ['cars', 'year'],
    ['buses', 'year'],
    ['equipment', 'year'],
    ['parts', 'yearFrom'],
  ] as const)('accepts in %s the same oldest year as the picker', (section, field) => {
    expect(FORM_CONTRACT[section].fields[field].min).toBe(MIN_LISTING_YEAR_BY_SECTION[section])
  })

  it('limits the licences a person typed, not the pictures of them', () => {
    const limit = FORM_CONTRACT.operators.fields.certifications.typedMaxLength!
    const pictures = [
      `https://res.cloudinary.com/souqone/image/upload/v1/${'a'.repeat(limit)}.jpg`,
      `file:///var/mobile/Containers/Data/${'b'.repeat(limit)}.jpg`,
    ]
    const errorsWith = (licence: string) =>
      validateValues('operators', { ...bases.operator.values, certifications: [...pictures, licence] })

    expect(errorsWith('ا'.repeat(limit))).toEqual([])
    expect(errorsWith('ا'.repeat(limit + 1))).toEqual([{ field: 'certifications', code: 'TOO_LONG' }])
  })

  // A limit or a rule the server adds later would otherwise be skipped here without a sound.
  it('knows every limit and rule kind the server publishes', () => {
    const limits = new Set<string>()
    const checks = new Set<string>()
    for (const { fields, rules } of Object.values(FORM_CONTRACT)) {
      for (const field of Object.values(fields)) Object.keys(field).forEach((key) => limits.add(key))
      rules.forEach((rule) => checks.add(rule.check.kind))
    }

    expect([...limits].sort()).toEqual([
      'list', 'max', 'maxItems', 'maxLength', 'maxNextYear', 'min', 'minItems', 'minLength',
      'pattern', 'positive', 'required', 'type', 'typedMaxLength', 'uploaded', 'values', 'when',
    ])
    expect(Object.keys(RULE_CHECKS)).toEqual(expect.arrayContaining([...checks]))
  })
})
