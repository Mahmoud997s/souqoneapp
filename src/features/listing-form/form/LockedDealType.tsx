import { StyleSheet, Text } from 'react-native'
import { Colors } from '../../../constants/colors'
import { FormTypography, Typography } from '../../../constants/typography'
import { DEAL_TYPE_LOCKED_HINT } from '../../../constants/options/dealType'
import { FieldShell } from '../ui/FieldShell'
import { look } from '../ui/look'
import { useFormValue } from './context'
import type { Choice } from './types'

/** A rented ad keeps its deal type until it is offered again. */
export function LockedDealType({ options }: { options: readonly Choice[] }) {
  const dealType = useFormValue<string>('dealType')
  return (
    <FieldShell name="dealType" label="نوع الإعلان">
      <Text style={s.value}>{options.find((choice) => choice.value === dealType)?.label}</Text>
      <Text style={s.hint}>{DEAL_TYPE_LOCKED_HINT}</Text>
    </FieldShell>
  )
}

const s = StyleSheet.create({
  value: { ...look.words, ...FormTypography.value.heavy, color: Colors.cardTitle },
  hint: { ...look.words, ...Typography.small.regular, color: Colors.cardSecondary },
})
