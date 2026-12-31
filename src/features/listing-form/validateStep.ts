import type { FormPhoto } from '../../utils/imageUpload'
import { validateValues, type FieldErrorCode, type FormSection, type FormValues } from './contract/validateValues'

/** What one section tells the shared validator about its form. */
export interface SectionDefinition<Form> {
  section: FormSection
  /** The step each field is asked for in. */
  steps: Readonly<Record<string, number>>
  messageFor: (field: string, code: FieldErrorCode) => string
  /** The step each photo belongs to, where they are not all asked for in the one of `images`. */
  photoStep?: (photo: FormPhoto) => number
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

/** The first step with something wrong, for the check made right before publishing. */
export function validateAllSteps<Form>(
  definition: SectionDefinition<Form>,
  form: Partial<Form>,
): { isValid: boolean; invalidStep: number | null; errors: Record<string, string> } {
  const last = Math.max(...Object.values(definition.steps))
  for (let step = 1; step <= last; step++) {
    const { isValid, errors } = validateStep(definition, step, form)
    if (!isValid) return { isValid, invalidStep: step, errors }
  }
  return { isValid: true, invalidStep: null, errors: {} }
}
