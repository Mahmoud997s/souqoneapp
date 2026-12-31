import { validateValues, type FieldErrorCode, type FormSection, type FormValues } from './contract/validateValues'

/** What one section tells the shared validator about its form. */
export interface SectionDefinition<Form> {
  section: FormSection
  /** The step each field is asked for in. */
  steps: Readonly<Record<string, number>>
  messageFor: (field: string, code: FieldErrorCode) => string
  /** The form's values, named and typed as the server receives them. */
  toValues: (form: Partial<Form>) => FormValues
}

export interface StepValidation {
  isValid: boolean
  errors: Record<string, string>
}

export function validateStep<Form>(
  definition: SectionDefinition<Form>,
  step: number,
  form: Partial<Form>,
): StepValidation {
  const errors: Record<string, string> = {}
  for (const { field, code } of validateValues(definition.section, definition.toValues(form))) {
    if (definition.steps[field] === step) errors[field] = definition.messageFor(field, code)
  }
  return { isValid: Object.keys(errors).length === 0, errors }
}
