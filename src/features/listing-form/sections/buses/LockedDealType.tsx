import { StyleSheet, Text } from 'react-native'
import { Colors } from '../../../../constants/colors'
import { FormTypography, Typography } from '../../../../constants/typography'
import { useFormValue } from '../../form/context'
import { FieldShell } from '../../ui/FieldShell'
import { look } from '../../ui/look'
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
  value: { ...look.words, ...FormTypography.value.heavy, color: Colors.cardTitle },
  hint: { ...look.words, ...Typography.small.regular, color: Colors.cardSecondary },
})
