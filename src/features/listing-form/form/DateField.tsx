import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import DateTimePickerModal from 'react-native-modal-datetime-picker'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { localDay, localTime, parseDay, parseTime } from '../../../utils/calendarDay'
import { formatSingleTimeDisplay } from '../../../utils/workingTime'
import { FieldShell } from '../ui/FieldShell'
import { look } from '../ui/look'
import type { IconName } from './types'
import { useFieldError, useFormValue, useSetValues } from './context'

interface DateFieldProps {
  name: string
  label: string
  note?: string
  placeholder: string
}

/** How one kind of moment is picked, read and written. */
interface Moment {
  mode: 'date' | 'time'
  icon: IconName
  testID: string
  parse: (text: string) => Date | undefined
  write: (moment: Date) => string
  shown: (text: string) => string
}

const DAY: Moment = { mode: 'date', icon: 'cal', testID: 'date', parse: parseDay, write: localDay, shown: (text) => text }
const TIME: Moment = { mode: 'time', icon: 'clock', testID: 'time', parse: parseTime, write: localTime, shown: (text) => formatSingleTimeDisplay(text) ?? text }

/** A calendar day, held as `YYYY-MM-DD` in the person's own time zone; empty when not given. */
export const DateField = (props: DateFieldProps) => <MomentField {...props} moment={DAY} />

/** A time of day, held as `HH:mm`; empty when not given. */
export const TimeField = (props: DateFieldProps) => <MomentField {...props} moment={TIME} />

function MomentField({ name, label, note, placeholder, moment }: DateFieldProps & { moment: Moment }) {
  const value = useFormValue<string>(name)
  const error = useFieldError([name])
  const setValues = useSetValues()
  const [isOpen, setOpen] = useState(false)
  const choose = (date: Date) => {
    setOpen(false)
    setValues({ [name]: moment.write(date) })
  }

  return (
    <FieldShell name={name} label={label} note={note} error={error}>
      <View style={s.row}>
        <Pressable testID={`${moment.testID}-${name}`} accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)} style={s.pick}>
          <Text style={[s.value, !value && s.placeholder]}>{value ? moment.shown(value) : placeholder}</Text>
          <FormIcon name={moment.icon} size={18} color={value ? Colors.primaryStrong : Colors.formIconRest} />
        </Pressable>
        {value ? (
          <Pressable
            testID={`${moment.testID}-clear-${name}`}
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
        mode={moment.mode}
        date={moment.parse(value ?? '') ?? new Date()}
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
