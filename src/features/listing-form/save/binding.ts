import type { FormBinding } from '../form/context'
import type { FormValues } from '../form/types'

interface HeldForm<Form> {
  formData: Form
  updateFields: (patch: Partial<Form>) => void
}

interface FormStore<Form> {
  <Selected>(select: (state: HeldForm<Form>) => Selected): Selected
  getState: () => HeldForm<Form>
}

/** Ties the fields to the store that holds the form, the new ad's or an edit's. */
export function storeBinding<Form extends FormValues>(useStore: FormStore<Form>): FormBinding {
  return {
    useValue: (select) => useStore((state) => select(state.formData)),
    getValues: () => useStore.getState().formData,
    set: (patch) => useStore.getState().updateFields(patch as Partial<Form>),
  }
}

/** The same for the edit of a published ad, which some fields say something more about. */
export function editBinding<Form extends FormValues>(useStore: FormStore<Form>): FormBinding {
  return { ...storeBinding(useStore), isEdit: true }
}
