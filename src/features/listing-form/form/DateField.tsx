import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import DateTimePickerModal from 'react-native-modal-datetime-picker'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { localDay, parseDay } from '../../../utils/calendarDay'
import { FieldShell } from '../ui/FieldShell'
import { useFieldError, useFormValue, useSetValues } from './context'

interface DateFieldProps {
  name: string
  label: string
  note?: string
  placeholder: string
}

/** A calendar day, held as `YYYY-MM-DD` in the person's own time zone; empty when not given. */
export function DateField({ name, label, note, placeholder }: DateFieldProps) {
  const value = useFormValue<string>(name)
  const error = useFieldError([name])
  const setValues = useSetValues()
  const [isOpen, setOpen] = useState(false)
  const choose = (date: Date) => {
    setOpen(false)
    setValues({ [name]: localDay(date) })
  }

  return (
    <FieldShell name={name} label={label} note={note} error={error}>
      <View style={s.row}>
        <Pressable testID={`date-${name}`} accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)} style={s.pick}>
          <Ionicons name="calendar-outline" size={18} color={value ? Colors.primaryStrong : Colors.textMuted} />
          <Text style={[s.value, !value && s.placeholder]}>{value || placeholder}</Text>
        </Pressable>
        {value ? (
          <Pressable
            testID={`date-clear-${name}`}
            accessibilityRole="button"
            accessibilityLabel={`امسح ${label}`}
            onPress={() => setValues({ [name]: '' })}
            style={s.clear}
          >
            <Ionicons name="close" size={18} color={Colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      <DateTimePickerModal
        isVisible={isOpen}
        mode="date"
        date={parseDay(value) ?? new Date()}
        onConfirm={choose}
        onCancel={() => setOpen(false)}
      />
    </FieldShell>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2 },
  pick: {
    flex: 1,
    minHeight: Spacing.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  value: { ...Typography.body.regular, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  placeholder: { color: Colors.textMuted },
  clear: { minWidth: Spacing.touch, minHeight: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
})
