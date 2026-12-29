import React, { memo, useCallback, useLayoutEffect, useRef } from 'react'
import { StyleSheet, type TextInput, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { OmaniPhoneField } from '../../../components/forms/OmaniPhoneField'
import { AppButton } from '../../../components/ui/AppButton'
import { GovernorateWilayaSelect } from '../../../components/ui/GovernorateWilayaSelect'
import { AUTH_COPY } from '../../../constants/authMessages'
import { Spacing } from '../../../constants/spacing'
import { AUTH_FIELD_LIMITS } from '../../../utils/authValidation'
import { AuthAlert } from '../components/AuthAlert'
import { AuthScreenShell } from '../components/AuthScreenShell'
import { ConsentChecks } from '../components/ConsentChecks'
import { FormField } from '../components/FormField'
import { useAuthCompletion } from '../hooks/useAuthCompletion'
import { useRegisterForm } from '../hooks/useRegisterForm'

const COPY = AUTH_COPY.register

type InputRef = React.ComponentRef<typeof TextInput>

/** The two place lists, drawn again only when the place changes. */
const PlaceFields = memo(GovernorateWilayaSelect)

export function RegisterPage() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>()
  const complete = useAuthCompletion(redirect)
  const { values, change, changePlace, place, errors, generalError, loading, consent, submit } = useRegisterForm(complete)

  const usernameRef = useRef<InputRef>(null)
  const emailRef = useRef<InputRef>(null)
  const phoneRef = useRef<InputRef>(null)
  const passwordRef = useRef<InputRef>(null)
  const confirmRef = useRef<InputRef>(null)

  // The last field sends the form. It keeps one function for that, so it is not drawn again as other fields change.
  const submitRef = useRef(submit)
  useLayoutEffect(() => {
    submitRef.current = submit
  })
  const submitFromKeyboard = useCallback(() => void submitRef.current(), [])
  const changePhone = useCallback((value: string) => change('phone', value), [change])
  const focusPassword = useCallback(() => passwordRef.current?.focus(), [])

  return (
    <AuthScreenShell
      testID="register-screen-shell"
      topBarTitle={COPY.topBarTitle}
      stickyFooter={
        <AppButton
          testID="register-submit-btn"
          title={COPY.submitButton}
          onPress={submit}
          loading={loading}
          visuallyDisabled={!consent.complete}
        />
      }
    >
      <View style={s.form}>
        {generalError ? <AuthAlert testID="register-general-error" text={generalError} /> : null}

        <FormField
          testID="register-name-input"
          name="displayName"
          label={COPY.displayNameLabel}
          iconRight="person-outline"
          placeholder={COPY.displayNamePlaceholder}
          value={values.displayName}
          error={errors.displayName}
          onChange={change}
          next={usernameRef}
          textContentType="name"
          autoComplete="name"
          maxLength={AUTH_FIELD_LIMITS.displayNameMax}
          editable={!loading}
        />
        <FormField
          ref={usernameRef}
          testID="register-username-input"
          name="username"
          label={COPY.usernameLabel}
          iconRight="at-outline"
          placeholder={COPY.usernamePlaceholder}
          value={values.username}
          error={errors.username}
          onChange={change}
          next={emailRef}
          textContentType="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={AUTH_FIELD_LIMITS.usernameMax}
          editable={!loading}
        />
        <FormField
          ref={emailRef}
          testID="register-email-input"
          name="email"
          label={COPY.emailLabel}
          iconRight="mail-outline"
          placeholder={COPY.emailPlaceholder}
          value={values.email}
          error={errors.email}
          onChange={change}
          next={phoneRef}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={AUTH_FIELD_LIMITS.emailMax}
          editable={!loading}
        />
        <OmaniPhoneField
          ref={phoneRef}
          testID="register-phone-input"
          label={COPY.phoneLabel}
          placeholder={COPY.phonePlaceholder}
          value={values.phone}
          error={errors.phone}
          onChangeText={changePhone}
          onSubmitEditing={focusPassword}
          returnKeyType="next"
          maxLength={AUTH_FIELD_LIMITS.phoneOmaniLength}
          editable={!loading}
        />
        <PlaceFields
          governorateId={place.governorateId}
          wilayaId={place.wilayaId}
          govLabelText={COPY.governorateLabel}
          cityLabelText={COPY.wilayaLabel}
          onLocationChange={changePlace}
          layout="row"
          fieldStyle="labeled"
        />
        <FormField
          ref={passwordRef}
          password
          testID="register-password-input"
          name="password"
          label={COPY.passwordLabel}
          placeholder={COPY.passwordPlaceholder}
          value={values.password}
          error={errors.password}
          onChange={change}
          next={confirmRef}
          textContentType="newPassword"
          autoComplete="new-password"
          editable={!loading}
        />
        <FormField
          ref={confirmRef}
          password
          testID="register-confirm-input"
          name="confirmPassword"
          label={COPY.confirmPasswordLabel}
          placeholder={COPY.confirmPasswordPlaceholder}
          value={values.confirmPassword}
          error={errors.confirmPassword}
          onChange={change}
          onDone={submitFromKeyboard}
          textContentType="newPassword"
          autoComplete="new-password"
          editable={!loading}
        />

        <ConsentChecks
          testIDPrefix="register"
          terms={consent.terms}
          age={consent.age}
          termsError={consent.errors.terms}
          ageError={consent.errors.age}
          onToggleTerms={consent.toggleTerms}
          onToggleAge={consent.toggleAge}
          disabled={loading}
        />
      </View>
    </AuthScreenShell>
  )
}

const s = StyleSheet.create({
  form: { gap: Spacing.space3 },
})
