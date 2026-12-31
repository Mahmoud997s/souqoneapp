import { StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { look } from './look'

interface FieldShellProps {
  /** Names the error's test id. */
  name: string
  label?: string
  /** Adds a red star after the label. */
  isRequired?: boolean
  note?: string
  error?: string
  children: React.ReactNode
}

/** A field's label, what it holds, and what is wrong with it. */
export function FieldShell({ name, label, isRequired, note, error, children }: FieldShellProps) {
  return (
    <View style={s.field}>
      {label ? <FieldLabel label={label} isRequired={isRequired} note={note} /> : null}
      {children}
      <FieldErrorText name={name} error={error} />
    </View>
  )
}

export function FieldLabel({ label, isRequired, note }: { label: string; isRequired?: boolean; note?: string }) {
  return (
    <View style={s.labelLine}>
      <Text style={s.label}>
        {label}
        {isRequired ? <Text style={s.star}> *</Text> : null}
      </Text>
      {note ? <Text style={look.note}>{note}</Text> : null}
    </View>
  )
}

export function FieldErrorText({ name, error }: { name: string; error?: string }) {
  if (!error) return null
  return (
    <View style={s.errorLine}>
      <FormIcon name="alert" size={14} color={Colors.dangerDeep} />
      <Text testID={`field-error-${name}`} style={s.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
        {error}
      </Text>
    </View>
  )
}

const s = StyleSheet.create({
  field: { gap: 6 },
  labelLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.space2 },
  label: { ...look.label, flexShrink: 1 },
  star: { color: Colors.error },
  errorLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  error: { ...look.words, ...Typography.small.bold, flexShrink: 1, color: Colors.dangerDeep },
})
