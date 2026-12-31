import type { FormValues } from '../../form/types'
import type { CarFormData } from '../../../../types/carForm.types'
import { validateCarStep } from './validate'

/** Fields whose own value changes what else is asked for. */
const SHAPERS = ['dealType', 'condition'] as const

function readFromContract(step: number, { dealType, condition }: Partial<CarFormData>): string[] {
  const asked = Object.keys(validateCarStep(step, { dealType, condition }).errors)
  // A field that shapes the form is asked for whatever it holds now.
  const shapers = Object.keys(validateCarStep(step, { dealType }).errors).filter((name) =>
    (SHAPERS as readonly string[]).includes(name),
  )
  // Either price will do, so the card says so and neither is marked.
  return [...new Set([...asked, ...shapers])].filter((name) => name !== 'dailyPrice')
}

const known = new Map<string, readonly string[]>()

/**
 * The fields the contract asks for as the ad stands: what an empty form of its shape is told. A
 * step is drawn on every keystroke, so each shape is asked of the contract once.
 */
export function requiredCarFields(step: number, values: FormValues): readonly string[] {
  const shape = values as Partial<CarFormData>
  const key = `${step}|${shape.dealType}|${shape.condition}`
  const fields = known.get(key) ?? readFromContract(step, shape)
  known.set(key, fields)
  return fields
}
