import type { CarFormData } from '../../../../types/carForm.types'
import { CAR_FIELD_STEP_MAP } from './definition'

const read = (form: CarFormData, name: string) => {
  // A photo gains its URL when uploaded, which is not a change to the ad.
  const value = name === 'images' ? form.images.map((photo) => photo.uri) : form[name as keyof CarFormData]
  return JSON.stringify(value ?? null)
}

/** The steps, counted from 1, that hold something other than the ad as it opened. */
export function changedSteps(form: CarFormData, opened: CarFormData): number[] {
  if (form === opened) return []
  const steps = Object.keys(CAR_FIELD_STEP_MAP)
    .filter((name) => read(form, name) !== read(opened, name))
    .map((name) => CAR_FIELD_STEP_MAP[name])
  return [...new Set(steps)].sort((a, b) => a - b)
}
