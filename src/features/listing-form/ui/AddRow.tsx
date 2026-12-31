import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { AppInput } from '../../../components/ui/AppInput'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'

interface AddRowProps {
  name: string
  placeholder: string
  onAdd: (value: string) => void
}

/** A line to write one more item and add it to a list. */
export function AddRow({ name, placeholder, onAdd }: AddRowProps) {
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
        placeholder={placeholder}
        value={own}
        onChangeText={setOwn}
        onSubmitEditing={add}
        maxLength={50}
      />
      <Pressable testID={`add-${name}`} accessibilityRole="button" onPress={add} style={s.button}>
        <Text style={s.word}>أضف</Text>
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2 },
  input: { flex: 1 },
  button: {
    minHeight: Spacing.touch,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.paleMint,
  },
  word: { ...Typography.body.heavy, color: Colors.primaryStrong },
})
