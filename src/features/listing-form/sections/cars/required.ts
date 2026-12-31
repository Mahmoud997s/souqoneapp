import type { FormValues } from '../../form/types'
import type { CarFormData } from '../../../../types/carForm.types'
import { validateCarStep } from './validate'

/** Fields whose own value changes what else is asked for. */
const SHAPERS = ['dealType', 'condition'] as const

/** The fields the contract asks for as the ad stands: what an empty form of its shape is told. */
export function requiredCarFields(step: number, values: FormValues): string[] {
  const { dealType, condition } = values as Partial<CarFormData>
  const asked = Object.keys(validateCarStep(step, { dealType, condition }).errors)
  // A field that shapes the form is asked for whatever it holds now.
  const shapers = Object.keys(validateCarStep(step, { dealType }).errors).filter((name) =>
    (SHAPERS as readonly string[]).includes(name),
  )
  // Either price will do, so the card says so and neither is marked.
  return [...new Set([...asked, ...shapers])].filter((name) => name !== 'dailyPrice')
}
