import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AUTH_COPY } from '../../constants/authMessages'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { Typography, lineHeightFor } from '../../constants/typography'
import { TermsConsentCheckbox } from '../moderation'
import {
  FLOATING_TOP_BAR_OCCUPIED_HEIGHT,
  FloatingGlassTopBar,
} from '../navigation/FloatingGlassTopBar'
import { AppButton } from '../ui/AppButton'
import { AgeConfirmationCheckbox } from './AgeConfirmationCheckbox'
import { AuthLogoDisc } from './AuthLogoDisc'
import { AUTH_LAYOUT_THRESHOLDS } from './authLayoutMetrics'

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
  onCancelHome?: () => void
}

const CONSENT_BUTTON_HEIGHT = 52

/**
 * Full-page new-account terms and 18+ age consent screen for Google / Apple sign-in
 * (D-515 N15: replaces the tiny centered dialog with a full-screen consent flow).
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
  onCancelHome,
}: OAuthTermsModalProps) {
  const insets = useSafeAreaInsets()
  const topOffset = insets.top + FLOATING_TOP_BAR_OCCUPIED_HEIGHT + Spacing.space4
  const bottomPadding = Math.max(insets.bottom, Spacing.space4)

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      onRequestClose={onCancel}
    >
      <View style={s.screen} testID="oauth-terms-modal">
        <LinearGradient
          colors={[Colors.consentGradientTop, Colors.chatHeaderBg, Colors.chatHeaderBg]}
          locations={[0, 0.28, 1]}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />

        <FloatingGlassTopBar
          title="إكمال إنشاء الحساب"
          topInset={insets.top}
          onBack={onCancel}
          testID="oauth-terms-top-bar"
        />

        <ScrollView
          style={s.scroll}
          contentContainerStyle={[s.scrollContent, { paddingTop: topOffset }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={s.brandBlock}>
            <AuthLogoDisc
              variant="logo"
              size={100}
              imageSize={82}
              accessibilityLabel={AUTH_COPY.common.brandName}
              testID="oauth-terms-logo"
            />
            <Text
              style={s.brandName}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {AUTH_COPY.common.brandName}
            </Text>
            <Text
              style={s.desc}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {AUTH_COPY.login.oauthModalDesc}
            </Text>
          </View>

          <View style={s.checkboxesBlock}>
            <TermsConsentCheckbox
              checked={termsChecked}
              onToggle={onToggleTerms}
              error={termsError || undefined}
              disabled={submitting}
              testIDPrefix="oauth-terms"
              plain
            />

            <AgeConfirmationCheckbox
              checked={ageChecked}
              onToggle={onToggleAge}
              error={ageError || undefined}
              disabled={submitting}
              testIDPrefix="oauth-age"
              surfaceVariant="plain"
            />
          </View>
        </ScrollView>

        <View
          style={[s.bottomBar, { paddingBottom: bottomPadding }]}
          testID="oauth-terms-confirm-bar"
        >
          <AppButton
            title={AUTH_COPY.login.oauthModalConfirmButton}
            onPress={onConfirm}
            loading={submitting}
            visuallyDisabled={!termsChecked || !ageChecked}
            style={s.primaryBtn}
            testID="oauth-terms-confirm-btn"
          />

          <TouchableOpacity
            style={s.cancelBtn}
            onPress={onCancelHome ?? onCancel}
            disabled={submitting}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="إلغاء والعودة للرئيسية"
            testID="oauth-terms-cancel"
          >
            <Text
              style={s.cancelText}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              إلغاء والعودة للرئيسية
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.chatHeaderBg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.space5,
    paddingBottom: Spacing.space5,
    gap: Spacing.space6,
    maxWidth: AUTH_LAYOUT_THRESHOLDS.contentMaxWidth,
    width: '100%',
    alignSelf: 'center',
  },
  brandBlock: {
    alignItems: 'center',
    gap: Spacing.space2,
  },
  brandName: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 22,
    lineHeight: lineHeightFor(22),
    color: Colors.text,
    textAlign: 'center',
    marginTop: Spacing.space1,
  },
  desc: {
    ...RTLText,
    fontFamily: Typography.bodyMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.textMuted,
    textAlign: 'center',
  },
  checkboxesBlock: {
    gap: Spacing.space2,
  },
  bottomBar: {
    paddingHorizontal: Spacing.space5,
    paddingTop: Spacing.space3,
    gap: Spacing.space3,
    maxWidth: AUTH_LAYOUT_THRESHOLDS.contentMaxWidth,
    width: '100%',
    alignSelf: 'center',
  },
  primaryBtn: {
    height: CONSENT_BUTTON_HEIGHT,
    borderRadius: Radius.lg,
  },
  cancelBtn: {
    height: CONSENT_BUTTON_HEIGHT,
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.text,
    textAlign: 'center',
  },
})
