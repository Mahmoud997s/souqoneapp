import type { ListingForm } from '../../../store/listingDraftStore'

const read = <Form extends ListingForm>(form: Form, name: string) => {
  // A photo gains its URL when uploaded, which is not a change to the ad.
  const value = name === 'images' ? form.images.map((photo) => photo.uri) : form[name as keyof Form]
  return JSON.stringify(value ?? null)
}

/** The steps, counted from 1, that hold something other than the ad as it opened. */
export function changedSteps<Form extends ListingForm>(
  form: Form,
  opened: Form,
  fieldSteps: Readonly<Record<string, number>>,
): number[] {
  if (form === opened) return []
  const steps = Object.keys(fieldSteps)
    .filter((name) => read(form, name) !== read(opened, name))
    .map((name) => fieldSteps[name])
  return [...new Set(steps)].sort((a, b) => a - b)
}
