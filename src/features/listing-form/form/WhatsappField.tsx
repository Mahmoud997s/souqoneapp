import { WhatsappToggle } from '../../../components/ui/WhatsappToggle'
import { useFormValue, useSetValues } from './context'
import type { FormValues, SpecRow } from './types'

export function whatsappRows(values: FormValues): SpecRow[] {
  const { whatsappEnabled } = values as { whatsappEnabled?: boolean }
  return [{ label: 'طرق التواصل', value: whatsappEnabled ? 'اتصال + واتساب' : 'اتصال', isWide: true }]
}

/** Whether the ad shows the WhatsApp button, on the account's own number. */
export function WhatsappField() {
  const value = useFormValue<boolean>('whatsappEnabled')
  const setValues = useSetValues()
  return <WhatsappToggle value={value === true} onValueChange={(whatsappEnabled) => setValues({ whatsappEnabled })} />
}
