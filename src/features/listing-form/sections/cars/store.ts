import { useMemo } from 'react'
import { useCarWizardStore } from '../../../../store/carWizardStore'
import type { CarFormData } from '../../../../types/carForm.types'
import type { FormBinding } from '../../form/context'

export const carBinding: FormBinding = {
  useValue: (select) => useCarWizardStore((state) => select(state.formData)),
  getValues: () => useCarWizardStore.getState().formData,
  set: (patch) => useCarWizardStore.getState().updateFields(patch as Partial<CarFormData>),
}

/** Whether an edit differs from the ad as it opened. The page draws again only when that changes. */
export function useCarEditDirty(listingId: string | undefined): boolean {
  const opened = useMemo(
    () => (listingId ? JSON.stringify(useCarWizardStore.getState().formData) : null),
    [listingId],
  )
  return useCarWizardStore((state) => opened !== null && JSON.stringify(state.formData) !== opened)
}
