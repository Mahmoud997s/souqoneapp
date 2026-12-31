import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import DateTimePickerModal from 'react-native-modal-datetime-picker'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { localDay, parseDay } from '../../../utils/calendarDay'
import { FieldShell } from '../ui/FieldShell'
import { look } from '../ui/look'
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
          <Text style={[s.value, !value && s.placeholder]}>{value || placeholder}</Text>
          <FormIcon name="cal" size={18} color={value ? Colors.primaryStrong : Colors.formIconRest} />
        </Pressable>
        {value ? (
          <Pressable
            testID={`date-clear-${name}`}
            accessibilityRole="button"
            accessibilityLabel={`امسح ${label}`}
            onPress={() => setValues({ [name]: '' })}
            style={s.clear}
          >
            <FormIcon name="x" size={18} color={Colors.formIconRest} />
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
  pick: { ...look.field, flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.space2, paddingHorizontal: 14 },
  value: { ...look.words, ...Typography.body.regular, flex: 1, color: Colors.cardTitle },
  placeholder: { color: Colors.formPlaceholder },
  clear: { minWidth: Spacing.touch, minHeight: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
})
