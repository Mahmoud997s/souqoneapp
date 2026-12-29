import React, { useState } from 'react'
import { AppButton } from '../../../components/ui/AppButton'
import { AppInput } from '../../../components/ui/AppInput'
import { SheetFrame } from '../../../components/ui/SheetFrame'
import { CardSystem } from '../../../constants/cardSystem'
import { AUTH_COPY, AUTH_VALIDATION_MESSAGES as MESSAGES } from '../../../constants/authMessages'
import { AUTH_FIELD_LIMITS, isValidNormalizedEmail, normalizeEmail } from '../../../utils/authValidation'

const COPY = AUTH_COPY.verify

interface ChangeEmailSheetProps {
  onClose: () => void
  /** Gives what to say under the field, or null once the account moved. */
  onSubmit: (email: string) => Promise<string | null>
}

/** The small window on the email check that moves the new account to another address. */
export function ChangeEmailSheet({ onClose, onSubmit }: ChangeEmailSheetProps) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const submit = async () => {
    if (sending) return
    const clean = normalizeEmail(email)
    if (!clean) return setError(MESSAGES.emailEmpty)
    if (!isValidNormalizedEmail(clean)) return setError(MESSAGES.emailInvalid)

    setSending(true)
    const refusal = await onSubmit(clean)
    setSending(false)
    if (refusal) setError(refusal)
    else onClose()
  }

  return (
    <SheetFrame testID="change-email" isOpen hasField title={COPY.changeEmail} closeLabel={COPY.closeLabel} onClose={onClose}>
      <AppInput
        testID="change-email-input"
        surface="card"
        label={COPY.newEmailLabel}
        iconRight="mail-outline"
        value={email}
        onChangeText={(value) => {
          setEmail(value)
          setError('')
        }}
        placeholder={AUTH_COPY.login.emailPlaceholder}
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus
        maxLength={AUTH_FIELD_LIMITS.emailMax}
        editable={!sending}
        returnKeyType="done"
        onSubmitEditing={submit}
        maxFontSizeMultiplier={CardSystem.maxFontScale}
        error={error}
        containerStyle={{ marginBottom: 12 }}
      />
      <AppButton testID="change-email-submit" title={COPY.newEmailSubmit} onPress={submit} loading={sending} />
    </SheetFrame>
  )
}
