import { StyleSheet, View } from 'react-native'
import { Spacing } from '../../../../constants/spacing'
import { toggled } from '../../../../utils/formValues'
import { formatSingleTimeDisplay } from '../../../../utils/workingTime'
import { useFieldError, useFormValue, useSetValues } from '../../form/context'
import { TimeField } from '../../form/DateField'
import type { FormValues, SpecRow } from '../../form/types'
import { Pills } from '../../ui/Chips'
import { FieldShell } from '../../ui/FieldShell'
import { Tiles } from '../../ui/Tiles'
import { DAY_CHOICES, inWeekOrder, presetOf, WEEK_PRESETS } from './options'
import { serviceValues } from './values'

const PRESET_CHOICES = [
  { value: 'all', label: 'كل الأسبوع' },
  { value: 'work', label: 'السبت للخميس' },
]
const CLEAR_CHOICE = { value: 'none', label: 'مسح' }

export function dayRows(values: FormValues): SpecRow[] {
  const days = inWeekOrder(serviceValues(values).workingDays ?? [])
  return [{ label: 'الأيام', value: days.join('، '), isWide: true }]
}

export function hourRows(values: FormValues): SpecRow[] {
  const { workingHoursOpen, workingHoursClose } = serviceValues(values)
  return [
    { label: 'من', value: formatSingleTimeDisplay(workingHoursOpen) ?? '' },
    { label: 'إلى', value: formatSingleTimeDisplay(workingHoursClose) ?? '' },
  ]
}

/** The days the service works, picked one by one or as one of the usual weeks. */
export function DaysField() {
  const days = useFormValue<string[] | undefined>('workingDays') ?? []
  const error = useFieldError(['workingDays'])
  const setValues = useSetValues()
  const change = (workingDays: readonly string[]) => setValues({ workingDays: [...workingDays] })

  return (
    <FieldShell name="workingDays" error={error}>
      <View style={s.stack}>
        <Pills
          name="week"
          options={days.length > 0 ? [...PRESET_CHOICES, CLEAR_CHOICE] : PRESET_CHOICES}
          value={presetOf(days)}
          onSelect={(preset) => change(WEEK_PRESETS[preset] ?? [])}
        />
        <Tiles name="workingDays" options={DAY_CHOICES} value={days} columns={4} onSelect={(day) => change(toggled(days, day))} />
      </View>
    </FieldShell>
  )
}

/** When the day's work starts and ends, side by side. */
export function HoursField() {
  return (
    <View style={s.pair}>
      <View style={s.half}>
        <TimeField name="workingHoursOpen" label="من" placeholder="اختر الوقت" />
      </View>
      <View style={s.half}>
        <TimeField name="workingHoursClose" label="إلى" placeholder="اختر الوقت" />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  stack: { gap: Spacing.space3 },
  pair: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
})
