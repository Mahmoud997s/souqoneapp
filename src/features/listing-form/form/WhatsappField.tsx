import { WhatsappToggle } from '../../../components/ui/WhatsappToggle'
import { useFormValue, useSetValues } from './context'

/** Whether the ad shows the WhatsApp button, on the account's own number. */
export function WhatsappField() {
  const value = useFormValue<boolean>('whatsappEnabled')
  const setValues = useSetValues()
  return <WhatsappToggle value={value === true} onValueChange={(whatsappEnabled) => setValues({ whatsappEnabled })} />
}
