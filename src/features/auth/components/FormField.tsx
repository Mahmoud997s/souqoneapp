import React, { forwardRef, memo } from 'react'
import type { TextInput } from 'react-native'
import { PasswordField } from '../../../components/forms/PasswordField'
import { AppInput, type AppInputProps } from '../../../components/ui/AppInput'
import { CardSystem } from '../../../constants/cardSystem'

interface FormFieldProps<Name extends string> extends Omit<AppInputProps, 'onChange' | 'onChangeText' | 'onSubmitEditing'> {
  name: Name
  onChange: (name: Name, value: string) => void
  /** The field the keyboard's next key goes to. */
  next?: React.RefObject<React.ComponentRef<typeof TextInput> | null>
  onDone?: () => void
  password?: boolean
}

function Field<Name extends string>(
  { name, onChange, next, onDone, password = false, ...props }: FormFieldProps<Name>,
  ref: React.ForwardedRef<React.ComponentRef<typeof TextInput>>,
) {
  const Input = password ? PasswordField : AppInput
  return (
    <Input
      ref={ref}
      surface="card"
      maxFontSizeMultiplier={CardSystem.maxFontScale}
      returnKeyType={next ? 'next' : 'done'}
      {...props}
      onChangeText={(value) => onChange(name, value)}
      onSubmitEditing={next ? () => next.current?.focus() : onDone}
    />
  )
}

/** One field of a long form. It is drawn again only when its own words change, so typing stays quick. */
export const FormField = memo(forwardRef(Field)) as <Name extends string>(
  props: FormFieldProps<Name> & React.RefAttributes<React.ComponentRef<typeof TextInput>>,
) => React.ReactElement
