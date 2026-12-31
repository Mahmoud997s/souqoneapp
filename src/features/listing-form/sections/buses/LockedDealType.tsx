import { StyleSheet, Text } from 'react-native'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import { useFormValue } from '../../form/context'
import { FieldShell } from '../../ui/FieldShell'
import { DEAL_CHOICES } from './options'

/** A rented bus keeps its deal type until it is offered again. */
export function LockedDealType({ hint }: { hint: string }) {
  const dealType = useFormValue<string>('dealType')
  return (
    <FieldShell name="dealType" label="نوع الإعلان">
      <Text style={s.value}>{DEAL_CHOICES.find((choice) => choice.value === dealType)?.label}</Text>
      <Text style={s.hint}>{hint}</Text>
    </FieldShell>
  )
}

const s = StyleSheet.create({
  value: { ...Typography.body.heavy, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  hint: { ...Typography.small.regular, color: Colors.textMuted, textAlign: 'left', writingDirection: 'rtl' },
})
