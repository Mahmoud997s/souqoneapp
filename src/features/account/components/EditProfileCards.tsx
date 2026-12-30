import React, { memo, useRef } from 'react'
import { type TextInput } from 'react-native'
import { OmaniPhoneField } from '../../../components/forms/OmaniPhoneField'
import { PasswordField } from '../../../components/forms/PasswordField'
import { AppInput } from '../../../components/ui/AppInput'
import { GovernorateWilayaSelect } from '../../../components/ui/GovernorateWilayaSelect'
import { ListCard } from '../../../components/ui/ListCard'
import { CardSystem } from '../../../constants/cardSystem'
import type { ProfileTextField } from '../../../hooks/useEditProfile'
import { FormField } from '../../auth/components/FormField'

// Each card is drawn again only when its own words change, so typing in one leaves the others alone.

interface IdentityCardProps {
  displayName: string
  bio: string
  displayNameError?: string
  bioError?: string
  onChange: (name: ProfileTextField, value: string) => void
}

export const IdentityCard = memo(function IdentityCard({
  displayName,
  bio,
  displayNameError,
  bioError,
  onChange,
}: IdentityCardProps) {
  const bioRef = useRef<React.ComponentRef<typeof TextInput>>(null)

  return (
    <ListCard fields title="المعلومات الأساسية" icon="person-outline">
      <FormField
        testID="edit-profile-display-name-input"
        name="displayName"
        label="الاسم المعروض"
        labelNote="مطلوب"
        iconRight="person-outline"
        placeholder="اكتب اسمك ليظهر للآخرين"
        value={displayName}
        error={displayNameError}
        onChange={onChange}
        next={bioRef}
        maxLength={50}
      />
      <FormField
        ref={bioRef}
        testID="edit-profile-bio-input"
        name="bio"
        label="نبذة عنك"
        labelNote={`اختياري · ${bio.length}/500`}
        iconRight="document-text-outline"
        placeholder="اكتب نبذة مختصرة عن نفسك أو نشاطك التجاري..."
        value={bio}
        error={bioError}
        onChange={onChange}
        multiline
        returnKeyType="default"
        maxLength={500}
      />
    </ListCard>
  )
})

interface ContactCardProps {
  phone: string
  phoneError?: string
  email: string
  /** Present, as a string, only while the server waits for the password before changing a verified phone. */
  password?: string
  passwordMessage?: string | null
  onPasswordChange?: (value: string) => void
  onChange: (name: ProfileTextField, value: string) => void
}

export const ContactCard = memo(function ContactCard({
  phone,
  phoneError,
  email,
  password,
  passwordMessage,
  onPasswordChange,
  onChange,
}: ContactCardProps) {
  return (
    <ListCard fields title="التواصل" icon="call-outline">
      <OmaniPhoneField
        testID="edit-profile-phone-input"
        label="رقم الهاتف"
        badge="مطلوب"
        hint="رقمك بيظهر للمشتري عند الاتصال أو الواتساب فقط"
        placeholder="98765432"
        maxLength={16}
        value={phone}
        error={phoneError}
        onChangeText={(value) => onChange('phone', value)}
      />
      {password === undefined ? null : (
        <PasswordField
          testID="edit-profile-current-password-input"
          surface="card"
          label="كلمة المرور الحالية"
          placeholder="أدخل كلمة المرور"
          value={password}
          onChangeText={onPasswordChange}
          error={passwordMessage ?? undefined}
          textContentType="password"
          autoComplete="current-password"
          autoFocus
          maxFontSizeMultiplier={CardSystem.maxFontScale}
        />
      )}
      <AppInput
        testID="edit-profile-email-input"
        surface="card"
        label="البريد الإلكتروني"
        labelNote="ثابت"
        iconRight="mail-outline"
        iconLeft="lock-closed-outline"
        value={email}
        editable={false}
        ltr
        maxFontSizeMultiplier={CardSystem.maxFontScale}
      />
    </ListCard>
  )
})

interface PlaceCardProps {
  governorateId: number | null
  wilayaId: number | null
  governorateName: string
  wilayaName: string
  wilayaError?: string
  onChange: (govId: number, wilId: number, govNameAr: string, wilNameAr: string) => void
}

export const PlaceCard = memo(function PlaceCard({
  governorateId,
  wilayaId,
  governorateName,
  wilayaName,
  wilayaError,
  onChange,
}: PlaceCardProps) {
  return (
    <ListCard fields title="الموقع" icon="location-outline">
      <GovernorateWilayaSelect
        governorateId={governorateId}
        wilayaId={wilayaId}
        fallbackGovName={governorateName}
        fallbackCityName={wilayaName}
        onLocationChange={onChange}
        govLabelText="المحافظة"
        cityLabelText="الولاية"
        cityError={wilayaError}
        citySubtitle="اختر الولاية أو المدينة التي تقيم فيها"
        layout="row"
        fieldStyle="labeled"
      />
    </ListCard>
  )
})
