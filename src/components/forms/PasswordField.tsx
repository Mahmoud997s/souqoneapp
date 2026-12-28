import React, { forwardRef, useState } from 'react'
import type { TextInput } from 'react-native'
import { AppInput, type AppInputProps } from '../ui/AppInput'

type PasswordFieldProps = Omit<AppInputProps, 'secureTextEntry' | 'iconLeft' | 'onIconLeftPress' | 'iconLeftAccessibilityLabel'>

/** A password field with the eye that shows what was typed. */
export const PasswordField = forwardRef<React.ComponentRef<typeof TextInput>, PasswordFieldProps>(
  function PasswordField(props, ref) {
    const [shown, setShown] = useState(false)
    return (
      <AppInput
        ref={ref}
        iconRight="lock-closed-outline"
        autoCapitalize="none"
        autoCorrect={false}
        {...props}
        secureTextEntry={!shown}
        iconLeft={shown ? 'eye' : 'eye-off'}
        onIconLeftPress={() => setShown((value) => !value)}
        iconLeftAccessibilityLabel={shown ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
      />
    )
  },
)
