import { EQUIPMENT_MAKE_OTHER, getEquipmentMakeLabel } from '../../../../constants/equipmentMakes'
import { useFieldError, useFormValue, useSetValues } from '../../form/context'
import type { FormValues, SpecRow } from '../../form/types'
import { FieldShell } from '../../ui/FieldShell'
import { Tiles } from '../../ui/Tiles'
import { MAKE_CHOICES } from './options'
import { equipmentValues } from './values'

export function makeRows(values: FormValues): SpecRow[] {
  const make = getEquipmentMakeLabel(equipmentValues(values).make)
  return make ? [{ label: 'الشركة المصنعة', value: make }] : []
}

/** A listed maker, or "other", which opens the field that takes its name. */
export function MakeField() {
  const make = useFormValue<string>('make')
  const isOtherMake = useFormValue<boolean>('isOtherMake')
  const isOptional = useFormValue<string>('dealType') === 'WANTED'
  // A typed name's error is shown by the field it is typed in.
  const error = useFieldError(isOtherMake ? [] : ['make'])
  const setValues = useSetValues()

  const choose = (value: string) => {
    const isOther = value === EQUIPMENT_MAKE_OTHER
    setValues({ isOtherMake: isOther, make: isOther ? '' : value })
  }

  return (
    <FieldShell name="make" label={isOptional ? 'الماركة / الشركة' : 'الماركة / الشركة *'} error={error}>
      <Tiles
        name="make"
        options={MAKE_CHOICES}
        value={isOtherMake ? EQUIPMENT_MAKE_OTHER : make}
        onSelect={choose}
        hasError={Boolean(error)}
        columns={3}
      />
    </FieldShell>
  )
}
