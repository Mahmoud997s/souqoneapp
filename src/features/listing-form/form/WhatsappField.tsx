import type { ListingPlace } from '../../../store/listingDraftStore'
import { SwitchRow } from '../ui/SwitchRow'
import { useFormValue, useSetValues } from './context'
import type { FormValues, SpecRow } from './types'

export function whatsappRows(values: FormValues): SpecRow[] {
  const { whatsappEnabled } = values as Partial<ListingPlace>
  return [{ label: 'واتساب', value: whatsappEnabled ? 'مفعّل' : 'غير مفعّل', isWide: true }]
}

/** Whether the ad shows the WhatsApp button, on the account's own number. */
export function WhatsappField() {
  const value = useFormValue<boolean>('whatsappEnabled')
  const setValues = useSetValues()
  return (
    <SwitchRow
      name="whatsappEnabled"
      title="واتساب"
      hint="زر واتساب على رقم حسابك"
      icon="whats"
      value={value === true}
      onChange={(whatsappEnabled) => setValues({ whatsappEnabled })}
    />
  )
}
