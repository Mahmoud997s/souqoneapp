import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { AppInput } from '../../../components/ui/AppInput'
import { Spacing } from '../../../constants/spacing'
import type { OwnEntry } from '../form/types'
import { FormButton } from './FormButton'
import { FIELD_HEIGHT } from './look'

interface AddRowProps extends OwnEntry {
  name: string
  onAdd: (value: string) => void
}

/** A line to write one more item and add it to a list. */
export function AddRow({ name, placeholder, maxLength, onAdd }: AddRowProps) {
  const [own, setOwn] = useState('')
  const add = () => {
    const value = own.trim()
    if (value) onAdd(value)
    setOwn('')
  }

  return (
    <View style={s.row}>
      <AppInput
        testID={`input-${name}-own`}
        containerStyle={s.input}
        surface="form"
        inputWrapStyle={s.field}
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        value={own}
        onChangeText={setOwn}
        onSubmitEditing={add}
        maxLength={maxLength}
      />
      <FormButton testID={`add-${name}`} title="أضف" variant="mint" onPress={add} />
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2 },
  input: { flex: 1 },
  field: { minHeight: FIELD_HEIGHT },
})
