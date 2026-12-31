import { StyleSheet, Text } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import { DEAL_TYPE_LOCKED_HINT } from '../../../constants/options/dealType'
import { FieldShell } from '../ui/FieldShell'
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
  value: { ...Typography.body.heavy, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  hint: { ...Typography.small.regular, color: Colors.textMuted, textAlign: 'left', writingDirection: 'rtl' },
})
