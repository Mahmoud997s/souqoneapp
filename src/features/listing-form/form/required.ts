import { FORM_CONTRACT } from '../contract/validateValues'
import { validateStep, type SectionDefinition } from '../validateStep'
import type { FormValues } from './types'

/**
 * The fields a section's contract asks for as the ad stands: what an empty form of its shape is
 * told. `shapers` are the fields, besides the deal type, whose value changes what else is asked for.
 */
export function requiredFieldsOf<Form>(definition: SectionDefinition<Form>, shapers: readonly string[] = []) {
  const all = ['dealType', ...shapers]
  // Where one of several fields will do, the card says so and none of them is marked.
  const either = new Set(
    FORM_CONTRACT[definition.section].rules
      .filter((rule) => rule.check.kind === 'anyPositive')
      .flatMap((rule) => rule.check.fields ?? []),
  )
  const known = new Map<string, readonly string[]>()
  const read = (step: number, held: Record<string, unknown>) => {
    const ask = (shape: readonly string[]) => {
      const form = Object.fromEntries(shape.map((name) => [name, held[name]]))
      return Object.keys(validateStep(definition, step, form as Partial<Form>).errors)
    }
    // A field that shapes the form is asked for whatever it holds now.
    const asked = [...ask(all), ...ask(['dealType']).filter((name) => all.includes(name))]
    return [...new Set(asked)].filter((name) => !either.has(name))
  }
  // A step is drawn on every keystroke, so each shape of the ad is asked of the contract once.
  return (step: number, values: FormValues): readonly string[] => {
    const held = values as Record<string, unknown>
    const key = [step, ...all.map((name) => held[name])].join('|')
    const fields = known.get(key) ?? read(step, held)
    known.set(key, fields)
    return fields
  }
}
