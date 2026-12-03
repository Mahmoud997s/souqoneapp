import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { AUTH_COPY } from '../../constants/authMessages'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Shadows } from '../../constants/shadows'
import { Spacing } from '../../constants/spacing'
import { Typography, lineHeightFor } from '../../constants/typography'
import { TermsConsentCheckbox } from '../moderation'
import { AppButton } from '../ui/AppButton'
import { AgeConfirmationCheckbox } from './AgeConfirmationCheckbox'
import { AUTH_LAYOUT_THRESHOLDS } from './authLayoutMetrics'
import { GlassButtonBar } from './GlassButtonBar'

export interface OAuthTermsModalProps {
  visible: boolean
  termsChecked: boolean
  termsError: string
  ageChecked: boolean
  ageError: string
  submitting: boolean
  onToggleTerms: () => void
  onToggleAge: () => void
  onConfirm: () => void
  onCancel: () => void
}

/**
 * New-account terms and 18+ age confirmation modal for Google / Apple sign-in
 * (extracted from `app/(auth)/login.tsx`, preserving all existing testIDs and consent behavior).
 */
export function OAuthTermsModal({
  visible,
  termsChecked,
  termsError,
  ageChecked,
  ageError,
  submitting,
  onToggleTerms,
  onToggleAge,
  onConfirm,
  onCancel,
}: OAuthTermsModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={s.overlay} testID="oauth-terms-modal">
        <View style={s.card}>
          <Text
            style={s.title}
            maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
          >
            {AUTH_COPY.login.oauthModalTitle}
          </Text>
          <Text
            style={s.desc}
            maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
          >
            {AUTH_COPY.login.oauthModalDesc}
          </Text>

          <TermsConsentCheckbox
            checked={termsChecked}
            onToggle={onToggleTerms}
            error={termsError || undefined}
            disabled={submitting}
            testIDPrefix="oauth-terms"
          />

          <AgeConfirmationCheckbox
            checked={ageChecked}
            onToggle={onToggleAge}
            error={ageError || undefined}
            disabled={submitting}
            testIDPrefix="oauth-age"
            surfaceVariant="modal"
          />

          <GlassButtonBar testID="oauth-terms-confirm-bar">
            <AppButton
              title={AUTH_COPY.login.oauthModalConfirmButton}
              onPress={onConfirm}
              loading={submitting}
              visuallyDisabled={!termsChecked || !ageChecked}
              testID="oauth-terms-confirm-btn"
            />
          </GlassButtonBar>

          <TouchableOpacity
            style={s.cancelBtn}
            onPress={onCancel}
            disabled={submitting}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={AUTH_COPY.common.cancel}
            testID="oauth-terms-cancel"
          >
            <Text
              style={s.cancelText}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {AUTH_COPY.common.cancel}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.scrimDark45,
    justifyContent: 'center',
    paddingHorizontal: Spacing.space4,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.space5,
    gap: Spacing.space3,
    ...Shadows.card2,
  },
  title: {
    ...RTLText,
    fontFamily: Typography.titleMd.fontFamily,
    fontSize: Typography.titleMd.fontSize,
    lineHeight: lineHeightFor(Typography.titleMd.fontSize),
    color: Colors.text,
    textAlign: 'left',
  },
  desc: {
    ...RTLText,
    fontFamily: Typography.bodyMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.textMuted,
    textAlign: 'left',
  },
  cancelBtn: {
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.textMuted,
  },
})
