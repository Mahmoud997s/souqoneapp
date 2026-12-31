import { StyleSheet, Text, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'

interface FieldShellProps {
  /** Names the error's test id. */
  name: string
  label?: string
  note?: string
  error?: string
  children: React.ReactNode
}

/** A field's label, what it holds, and what is wrong with it. */
export function FieldShell({ name, label, note, error, children }: FieldShellProps) {
  return (
    <View style={s.field}>
      {label ? (
        <View style={s.labelLine}>
          <Text style={s.label}>{label}</Text>
          {note ? <Text style={s.note}>{note}</Text> : null}
        </View>
      ) : null}
      {children}
      <FieldErrorText name={name} error={error} />
    </View>
  )
}

export function FieldErrorText({ name, error }: { name: string; error?: string }) {
  if (!error) return null
  return (
    <Text testID={`field-error-${name}`} style={s.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
      {error}
    </Text>
  )
}

const s = StyleSheet.create({
  field: { gap: Spacing.space2 },
  labelLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.space2 },
  label: { ...Typography.label.bold, color: Colors.text, textAlign: 'left', writingDirection: 'rtl', flexShrink: 1 },
  note: { ...Typography.tiny.regular, color: Colors.textMuted },
  error: { ...Typography.small.bold, color: Colors.error, textAlign: 'left', writingDirection: 'rtl' },
})
