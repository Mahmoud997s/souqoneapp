import { AppInput } from '../../../components/ui/AppInput'
import { toggled } from '../../../utils/formValues'
import { ChoiceCards } from '../ui/ChoiceCards'
import { Chips } from '../ui/Chips'
import { Counter } from '../ui/Counter'
import { FieldShell } from '../ui/FieldShell'
import { PriceInput } from '../ui/PriceInput'
import { Segmented } from '../ui/Segmented'
import { SwitchRow } from '../ui/SwitchRow'
import { Tiles } from '../ui/Tiles'
import { useFieldError, useFormValue, useSetValues } from './context'
import { SwatchTiles, YearTiles } from './ListFields'
import type { ValueField } from './types'

interface Props {
  field: ValueField
  isRequired: boolean
}

/** One field of a definition. It alone renders again when its value or its error changes. */
export function ValueFieldView({ field, isRequired }: Props) {
  const value = useFormValue<unknown>(field.name)
  const error = useFieldError([field.name])
  const setValues = useSetValues()
  const change = (next: unknown) => setValues({ [field.name]: next })
  const label = isRequired ? `${field.label} *` : field.label
  const note = isRequired ? undefined : field.note
  const text = typeof value === 'string' ? value : ''
  const list = Array.isArray(value) ? (value as string[]) : []
  const choice = { name: field.name, value: text, onSelect: change, hasError: Boolean(error) }

  if (field.kind === 'text' || field.kind === 'number') {
    const length = field.kind === 'text' ? `${text.length}/${field.maxLength}` : note
    return (
      <AppInput
        testID={`input-${field.name}`}
        label={field.kind === 'number' ? `${label} (${field.unit})` : label}
        labelNote={length}
        placeholder={field.placeholder}
        value={text}
        onChangeText={change}
        maxLength={field.maxLength}
        multiline={field.kind === 'text' && field.multiline}
        keyboardType={field.kind === 'number' ? (field.decimal ? 'decimal-pad' : 'number-pad') : undefined}
        error={error}
      />
    )
  }

  if (field.kind === 'switch') {
    return <SwitchRow name={field.name} title={field.label} hint={field.hint} icon={field.icon} value={value === true} onChange={change} />
  }

  const body = () => {
    switch (field.kind) {
      case 'cards':
        return <ChoiceCards {...choice} options={field.options} isStacked={field.isStacked} />
      case 'segmented':
        return <Segmented {...choice} options={field.options} />
      case 'tiles':
        return field.isMany ? (
          <Tiles {...choice} value={list} onSelect={(item) => change(toggled(list, item))} options={field.options} columns={field.columns} />
        ) : (
          <Tiles {...choice} options={field.options} columns={field.columns} />
        )
      case 'years':
        return <YearTiles {...choice} minYear={field.minYear} />
      case 'swatches':
        return <SwatchTiles {...choice} shown={field.options} all={field.more} title={field.label} />
      case 'counter':
        return <Counter name={field.name} label={field.label} value={text} min={field.min} start={field.start} onChange={change} />
      case 'chips':
        return <Chips name={field.name} options={field.options} values={list} onChange={change} addPlaceholder={field.addPlaceholder} />
      case 'price':
        return <PriceInput name={field.name} label={field.label} value={text} onChange={change} hasError={Boolean(error)} />
    }
  }

  const isBare = field.kind === 'cards' || field.kind === 'price'
  return (
    <FieldShell name={field.name} label={isBare ? undefined : label} note={note} error={error}>
      {body()}
    </FieldShell>
  )
}
