import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Platform,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { OmaniPhoneField } from '../forms/OmaniPhoneField'
import { PasswordField } from '../forms/PasswordField'
import { Shadows } from '../../constants/shadows'
import { Fonts, InputTypography, Typography } from '../../constants/typography'

interface EditProfileFormProps {
  displayName: string
  email: string
  phone: string
  bio: string

  focusedField: string | null
  onFocusField: (field: string) => void
  onBlurField: () => void

  governorateId: number | null
  governorateName: string

  wilayaId: number | null
  wilayaName: string

  onDisplayNameChange: (value: string) => void
  onPhoneChange: (value: string) => void
  onBioChange: (value: string) => void

  onGovernoratePress: () => void
  onWilayaPress: () => void

  errors?: {
    displayName?: string
    phone?: string
    bio?: string
  }

  phoneTrailingAccessory?: React.ReactNode

  /** Present only while the server waits for the password before changing a verified phone. */
  passwordStep?: {
    value: string
    message: string
    onChange: (value: string) => void
  }
}

export function EditProfileForm({
  displayName,
  email,
  phone,
  bio,
  focusedField,
  onFocusField,
  onBlurField,
  governorateId,
  governorateName,
  wilayaId,
  wilayaName,
  onDisplayNameChange,
  onPhoneChange,
  onBioChange,
  onGovernoratePress,
  onWilayaPress,
  errors = {},
  phoneTrailingAccessory,
  passwordStep,
}: EditProfileFormProps) {
  return (
    <>
      {/* ── Section 1: Basic Info (RTL Arabic Fields) ── */}
      <View style={s.sectionWrap}>
        <Text style={s.sectionHeaderTitle}>المعلومات الأساسية</Text>
        <View style={s.cardGroup}>
          {/* Display Name Field */}
          <View style={s.fieldWrapper}>
            <View style={s.fieldLabelRow}>
              <Text style={s.label}>الاسم المستعار</Text>
              <View style={s.badgeRequired}>
                <Text style={s.badgeRequiredText}>مطلوب</Text>
              </View>
            </View>
            <View
              style={[
                s.inputBox,
                focusedField === 'displayName' && s.inputBoxFocused,
                !!errors.displayName && s.inputBoxError,
              ]}
            >
              <Ionicons
                name="person-outline"
                size={18}
                color={
                  errors.displayName
                    ? Colors.error
                    : focusedField === 'displayName'
                      ? Colors.primary
                      : Colors.slateText
                }
                style={s.fieldIconStart}
              />
              <TextInput
                testID="edit-profile-display-name-input"
                style={s.textInputRtl}
                placeholder="اكتب اسمك ليظهر للآخرين"
                placeholderTextColor={Colors.slateMuted}
                value={displayName}
                onChangeText={onDisplayNameChange}
                onFocus={() => onFocusField('displayName')}
                onBlur={onBlurField}
                textAlign="right"
                textAlignVertical="center"
                maxLength={50}
              />
            </View>
            {errors.displayName ? (
              <Text style={s.errorText} testID="edit-profile-display-name-error">
                {errors.displayName}
              </Text>
            ) : null}
          </View>

          {/* Bio Field */}
          <View style={s.fieldWrapper}>
            <View style={s.fieldLabelRow}>
              <View style={s.rowWithCounter}>
                <Text style={s.label}>نبذة عنك</Text>
                <Text style={s.charCounter}>{bio.length}/500</Text>
              </View>
              <View style={s.badgeOptional}>
                <Text style={s.badgeOptionalText}>اختياري</Text>
              </View>
            </View>
            <View
              style={[
                s.inputBoxMultiline,
                focusedField === 'bio' && s.inputBoxFocused,
                !!errors.bio && s.inputBoxError,
              ]}
            >
              <Ionicons
                name="document-text-outline"
                size={18}
                color={
                  errors.bio
                    ? Colors.error
                    : focusedField === 'bio'
                      ? Colors.primary
                      : Colors.slateText
                }
                style={s.fieldIconMultilineStart}
              />
              <TextInput
                testID="edit-profile-bio-input"
                style={s.textInputMultiline}
                placeholder="اكتب نبذة مختصرة عن نفسك أو نشاطك التجاري..."
                placeholderTextColor={Colors.slateMuted}
                value={bio}
                onChangeText={onBioChange}
                onFocus={() => onFocusField('bio')}
                onBlur={onBlurField}
                multiline
                maxLength={500}
                textAlign="right"
                textAlignVertical="top"
              />
            </View>
            {errors.bio ? (
              <Text style={s.errorText} testID="edit-profile-bio-error">
                {errors.bio}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* ── Section 2: Contact Info (LTR Phone & Email) ── */}
      <View style={s.sectionWrap}>
        <Text style={s.sectionHeaderTitle}>معلومات التواصل</Text>
        <View style={s.cardGroup}>
          {/* Phone Field (LTR with trailingAccessory slot) */}
          <OmaniPhoneField
            label="رقم الهاتف"
            badge="مطلوب"
            hint="رقمك بيظهر للمشتري عند الاتصال أو الواتساب فقط"
            placeholder="98765432"
            maxLength={16}
            value={phone}
            onChangeText={onPhoneChange}
            onFocus={() => onFocusField('phone')}
            onBlur={onBlurField}
            error={errors.phone}
            trailingAccessory={phoneTrailingAccessory}
            testID="edit-profile-phone-input"
          />

          {passwordStep ? (
            <PasswordField
              testID="edit-profile-current-password-input"
              label="كلمة المرور الحالية"
              placeholder="أدخل كلمة المرور"
              value={passwordStep.value}
              onChangeText={passwordStep.onChange}
              error={passwordStep.message}
              textContentType="password"
              autoComplete="current-password"
              autoFocus
            />
          ) : null}

          {/* Email Field (Read Only, LTR) */}
          <View style={s.fieldWrapper}>
            <View style={s.fieldLabelRow}>
              <Text style={s.label}>البريد الإلكتروني</Text>
              <View style={s.badgeLocked}>
                <Ionicons name="lock-closed" size={10} color={Colors.slateText} style={{ marginEnd: 3 }} />
                <Text style={s.badgeLockedText}>ثابت</Text>
              </View>
            </View>
            <View style={[s.inputBoxLtr, s.inputBoxDisabled]}>
              <Ionicons
                name="mail-outline"
                size={18}
                color={Colors.slateMuted}
                style={s.fieldIconLtrStart}
              />
              <TextInput
                testID="edit-profile-email-input"
                style={s.textInputLtr}
                placeholder="بريدك الإلكتروني"
                placeholderTextColor={Colors.slateMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                editable={false}
                textAlign="left"
                textAlignVertical="center"
              />
            </View>
          </View>
        </View>
      </View>

      {/* ── Section 3: Location ── */}
      <View style={s.sectionWrap}>
        <Text style={s.sectionHeaderTitle}>الموقع الجغرافي</Text>
        <View style={s.cardGroup}>
          {/* Governorate Field */}
          <View style={s.fieldWrapper}>
            <View style={s.fieldLabelRow}>
              <Text style={s.label}>المحافظة</Text>
            </View>
            <TouchableOpacity
              testID="edit-profile-governorate-btn"
              style={[s.inputBox, governorateId !== null && s.inputBoxActive]}
              activeOpacity={0.75}
              onPress={onGovernoratePress}
            >
              <Ionicons
                name="location-outline"
                size={18}
                color={governorateId ? Colors.primary : Colors.slateText}
                style={s.fieldIconStart}
              />
              <Text
                style={[s.inputTextDisplay, !governorateName && s.placeholderText]}
                numberOfLines={1}
              >
                {governorateName || 'اختر المحافظة'}
              </Text>
              <Ionicons
                name="chevron-down"
                size={16}
                color={governorateId ? Colors.primary : Colors.slateMuted}
                style={s.fieldIconEnd}
              />
            </TouchableOpacity>
          </View>

          {/* Wilaya Field */}
          <View style={s.fieldWrapper}>
            <View style={s.fieldLabelRow}>
              <Text style={s.label}>الولاية / المدينة</Text>
            </View>
            <TouchableOpacity
              testID="edit-profile-wilaya-btn"
              style={[
                s.inputBox,
                !governorateId && s.inputBoxDisabled,
                wilayaId !== null && s.inputBoxActive,
              ]}
              activeOpacity={0.75}
              onPress={onWilayaPress}
              disabled={!governorateId}
            >
              <Ionicons
                name="business-outline"
                size={18}
                color={!governorateId ? Colors.slateBorderStrong : wilayaId ? Colors.primary : Colors.slateText}
                style={s.fieldIconStart}
              />
              <Text
                style={[
                  s.inputTextDisplay,
                  !wilayaName && s.placeholderText,
                  !governorateId && { color: Colors.slateMuted },
                ]}
                numberOfLines={1}
              >
                {wilayaName || 'اختر الولاية'}
              </Text>
              <Ionicons
                name="chevron-down"
                size={16}
                color={!governorateId ? Colors.slateBorderStrong : wilayaId ? Colors.primary : Colors.slateMuted}
                style={s.fieldIconEnd}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </>
  )
}

const s = StyleSheet.create({
  /* Sections & Cards */
  sectionWrap: {
    marginBottom: 14,
  },
  sectionHeaderTitle: {
    ...Typography.label.bold,
    color: Colors.slateText,
    marginBottom: 7,
    paddingHorizontal: 4,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  cardGroup: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    gap: 12,
    ...Shadows.softCard,
  },

  /* Form Fields */
  fieldWrapper: {
    gap: 4,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginBottom: 2,
  },
  rowWithCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    ...Typography.label.bold,
    color: Colors.slateDark,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  charCounter: {
    ...Typography.tiny.regular,
    color: Colors.slateMuted,
    writingDirection: 'ltr',
  },
  badgeRequired: {
    backgroundColor: Colors.dangerBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  badgeRequiredText: {
    ...Typography.micro.bold,
    color: Colors.error,
    writingDirection: 'rtl',
  },
  badgeOptional: {
    backgroundColor: Colors.slateSubtleBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeOptionalText: {
    ...Typography.micro.regular,
    color: Colors.slateText,
    writingDirection: 'rtl',
  },
  badgeLocked: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.slateSubtleBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeLockedText: {
    ...Typography.micro.bold,
    color: Colors.slateText,
    writingDirection: 'rtl',
  },

  /* Input Boxes */
  inputBox: {
    height: 48,
    backgroundColor: Colors.slateSurface,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  inputBoxLtr: {
    height: 48,
    backgroundColor: Colors.slateSurface,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    ...Platform.select({
      ios: { direction: 'ltr' as const },
      default: {},
    }),
  },
  inputBoxMultiline: {
    minHeight: 88,
    backgroundColor: Colors.slateSurface,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputBoxFocused: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  inputBoxActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  inputBoxError: {
    borderColor: Colors.error,
    backgroundColor: Colors.dangerSurface,
  },
  inputBoxDisabled: {
    backgroundColor: Colors.slateSubtleBg,
    borderColor: Colors.slateBorder,
  },

  /* Field Icons */
  fieldIconStart: {
    marginEnd: 10,
  },
  fieldIconLtrStart: {
    marginEnd: 10,
  },
  fieldIconMultilineStart: {
    marginEnd: 10,
    marginTop: 2,
  },
  fieldIconEnd: {
    marginStart: 8,
  },

  /* Text Inputs */
  textInputRtl: {
    flex: 1,
    height: '100%',
    ...InputTypography.body.bold,
    color: Colors.slateHeading,
    textAlign: 'right',
    writingDirection: 'rtl',
    textAlignVertical: 'center',
    paddingVertical: 0,
    ...Platform.select({
      android: { includeFontPadding: false },
      default: {},
    }),
  },
  textInputLtr: {
    flex: 1,
    height: '100%',
    ...InputTypography.body.bold,
    color: Colors.slateText,
    textAlign: 'left',
    writingDirection: 'ltr',
    textAlignVertical: 'center',
    paddingVertical: 0,
    ...Platform.select({
      android: { includeFontPadding: false },
      default: {},
    }),
  },
  textInputMultiline: {
    flex: 1,
    minHeight: 68,
    ...InputTypography.label.regular,
    color: Colors.slateHeading,
    textAlign: 'right',
    writingDirection: 'rtl',
    textAlignVertical: 'top',
    paddingTop: 0,
    paddingBottom: 0,
  },
  inputTextDisplay: {
    flex: 1,
    ...Typography.body.bold,
    color: Colors.slateHeading,
    textAlign: 'left',
    writingDirection: 'rtl',
    textAlignVertical: 'center',
    ...Platform.select({
      android: { includeFontPadding: false },
      default: {},
    }),
  },
  placeholderText: {
    fontFamily: Fonts.regular,
    color: Colors.slateMuted,
  },

  /* Hints and Errors */
  errorText: {
    width: '100%',
    alignSelf: 'stretch',
    ...Typography.tiny.regular,
    color: Colors.error,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2,
    paddingHorizontal: 2,
  },
})
