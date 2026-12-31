import { StyleSheet } from 'react-native'
import { AppInput } from '../../../components/ui/AppInput'
import { toggled } from '../../../utils/formValues'
import { ChoiceCards } from '../ui/ChoiceCards'
import { ChoiceRows } from '../ui/ChoiceRows'
import { Chips, Pills } from '../ui/Chips'
import { Counter } from '../ui/Counter'
import { FieldShell } from '../ui/FieldShell'
import { FIELD_HEIGHT, look } from '../ui/look'
import { PriceInput } from '../ui/PriceInput'
import { Segmented } from '../ui/Segmented'
import { SwitchRow } from '../ui/SwitchRow'
import { Tiles } from '../ui/Tiles'
import { useFieldError, useFormValue, useSetValues } from './context'
import { useNextField } from './focusChain'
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
  const { keep, goNext } = useNextField(field.name)
  const change = (next: unknown) => setValues({ [field.name]: next })
  const note = isRequired ? undefined : field.note
  const text = typeof value === 'string' ? value : ''
  const list = Array.isArray(value) ? (value as string[]) : []
  const choice = { name: field.name, value: text, onSelect: change, hasError: Boolean(error) }
  const shell = { name: field.name, label: field.label, isRequired, error }

  if (field.kind === 'text' || field.kind === 'number') {
    const isLong = field.kind === 'text' && field.multiline
    const count = field.kind === 'text' && !field.isCode && !field.hideCount ? `${text.length}/${field.maxLength}` : undefined
    return (
      <FieldShell {...shell} note={count ?? note}>
        <AppInput
          ref={keep}
          testID={`input-${field.name}`}
          accessibilityLabel={field.label}
          surface="form"
          inputWrapStyle={[s.box, isLong && s.long, error && look.wrongFill]}
          suffix={field.kind === 'number' ? field.unit : undefined}
          placeholder={field.placeholder}
          value={text}
          onChangeText={change}
          maxLength={field.maxLength}
          multiline={isLong}
          // A long text keeps its return key for new lines.
          returnKeyType={goNext && !isLong ? 'next' : undefined}
          submitBehavior={goNext && !isLong ? 'submit' : undefined}
          onSubmitEditing={isLong ? undefined : goNext}
          ltr={field.kind === 'text' && field.isCode}
          keyboardType={field.kind === 'number' ? (field.decimal ? 'decimal-pad' : 'number-pad') : undefined}
        />
      </FieldShell>
    )
  }

  if (field.kind === 'switch') {
    return <SwitchRow name={field.name} title={field.label} hint={field.hint} icon={field.icon} value={value === true} onChange={change} />
  }

  const body = () => {
    switch (field.kind) {
      case 'cards':
        return <ChoiceCards {...choice} options={field.options} />
      case 'rows':
        return <ChoiceRows {...choice} options={field.options} />
      case 'segmented':
        return <Segmented {...choice} options={field.options} />
      case 'tiles':
        return (
          <Tiles
            {...choice}
            {...(field.isMany ? { value: list, onSelect: (item: string) => change(toggled(list, item)) } : null)}
            options={field.options}
            columns={field.columns}
            isCategory={field.isCategory}
          />
        )
      case 'years':
        return <YearTiles {...choice} minYear={field.minYear} />
      case 'swatches':
        return <SwatchTiles {...choice} shown={field.options} all={field.more} title={field.label} />
      case 'pills':
        return <Pills {...choice} options={field.options} />
      case 'counter':
        return <Counter name={field.name} label={field.label} value={text} min={field.min} start={field.start} onChange={change} />
      case 'chips':
        return <Chips name={field.name} options={field.options} values={list} onChange={change} own={field.own} />
      case 'price':
        return (
          <PriceInput
            name={field.name}
            label={field.label}
            caption={field.caption}
            isRequired={isRequired}
            value={text}
            onChange={change}
            hasError={Boolean(error)}
          />
        )
    }
  }

  // The big choices and prices speak for themselves; the card they stand in names them.
  const isBare = field.kind === 'cards' || field.kind === 'rows' || field.kind === 'price' || field.unlabeled
  const chosen = field.kind === 'swatches' ? field.more.find((option) => option.value === text)?.label : undefined

  return (
    <FieldShell {...shell} label={isBare ? undefined : field.label} note={chosen ?? note}>
      {body()}
    </FieldShell>
  )
}

const s = StyleSheet.create({ box: { minHeight: FIELD_HEIGHT }, long: { minHeight: 112 } })
