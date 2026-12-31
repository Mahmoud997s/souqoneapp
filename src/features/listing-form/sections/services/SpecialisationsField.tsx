import { StyleSheet, Text } from 'react-native'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import { useFieldError, useFormValue, useSetValues } from '../../form/context'
import type { FormValues, SpecRow } from '../../form/types'
import { Chips } from '../../ui/Chips'
import { FieldShell } from '../../ui/FieldShell'
import { look } from '../../ui/look'
import { specialisationChoices } from './options'
import { serviceValues, specialisationsOf } from './values'

export function specialisationRows(values: FormValues): SpecRow[] {
  const form = serviceValues(values)
  const chosen = new Set(specialisationsOf(form))
  const words = specialisationChoices(form.serviceType).filter((choice) => chosen.has(choice.value))
  return [{ label: 'التخصصات', value: words.map((choice) => choice.label).join('، '), isWide: true }]
}

/** What the chosen type of service can specialise in. */
export function SpecialisationsField() {
  const serviceType = useFormValue<string>('serviceType')
  const chosen = useFormValue<string[] | undefined>('specializations') ?? []
  const error = useFieldError(['specializations'])
  const setValues = useSetValues()

  if (!serviceType) return <Text style={s.hint}>اختر نوع الخدمة أولاً</Text>
  return (
    <FieldShell name="specializations" error={error}>
      <Chips
        name="specializations"
        options={specialisationChoices(serviceType)}
        values={specialisationsOf({ serviceType, specializations: chosen })}
        onChange={(specializations) => setValues({ specializations })}
      />
    </FieldShell>
  )
}

const s = StyleSheet.create({
  hint: { ...look.words, ...Typography.small.regular, color: Colors.cardSecondary },
})
