import type { ListingForm } from '../../../store/listingDraftStore'
import type { SectionDefinition } from '../validateStep'

const read = <Form extends ListingForm>(form: Form, name: string) => {
  // A photo gains its URL when uploaded, which is not a change to the ad.
  const value = name === 'images' ? form.images.map((photo) => photo.uri) : form[name as keyof Form]
  return JSON.stringify(value ?? null)
}

type ChangeMap<Form> = Pick<SectionDefinition<Form>, 'steps' | 'photoStep'>

/** The steps whose own photos differ, where a section's photos are asked for in several. */
function changedPhotoSteps<Form extends ListingForm>(form: Form, opened: Form, { steps, photoStep }: ChangeMap<Form>) {
  if (!photoStep) return []
  const urisIn = (held: Form, step: number) =>
    JSON.stringify(held.images.filter((photo) => photoStep(photo) === step).map((photo) => photo.uri))
  return [...new Set(Object.values(steps))].filter((step) => urisIn(form, step) !== urisIn(opened, step))
}

/** The steps, counted from 1, that hold something other than the ad as it opened. */
export function changedSteps<Form extends ListingForm>(form: Form, opened: Form, map: ChangeMap<Form>): number[] {
  if (form === opened) return []
  const steps = Object.keys(map.steps)
    .filter((name) => read(form, name) !== read(opened, name))
    .map((name) => map.steps[name])
  return [...new Set([...steps, ...changedPhotoSteps(form, opened, map)])].sort((a, b) => a - b)
}
