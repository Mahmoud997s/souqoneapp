import React from 'react'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BrandStack } from '../../../components/brand/BrandStack'
import { PageTitle } from '../../../components/navigation/PageTitle'
import { AppButton } from '../../../components/ui/AppButton'
import { CardSystem } from '../../../constants/cardSystem'
import { AUTH_COPY } from '../../../constants/authMessages'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { ConsentChecks } from '../components/ConsentChecks'
import type { Consent } from '../hooks/useConsent'
import { AUTH_LAYOUT_THRESHOLDS } from '../model/authLayoutMetrics'

interface ConsentPageProps {
  consent: Consent
  submitting: boolean
  onConfirm: () => void
  /** Back to the sign-in page. */
  onBack: () => void
  /** Into the app without an account. */
  onLeave: () => void
}

/** What a new Google or Apple account agrees to before it is made. */
export function ConsentPage({ consent, submitting, onConfirm, onBack, onLeave }: ConsentPageProps) {
  const insets = useSafeAreaInsets()
  return (
    <View style={[s.page, { paddingTop: insets.top }]} testID="oauth-terms-modal">
      <PageTitle testID="consent-title" title={AUTH_COPY.consent.title} onBack={onBack} size="compact" />

      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={s.brand}>
          <BrandStack />
          <Text style={s.words} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {AUTH_COPY.login.oauthModalDesc}
          </Text>
        </View>
        <ConsentChecks
          testIDPrefix="oauth"
          termsFirst
          terms={consent.terms}
          age={consent.age}
          termsError={consent.errors.terms}
          ageError={consent.errors.age}
          onToggleTerms={consent.toggleTerms}
          onToggleAge={consent.toggleAge}
          disabled={submitting}
        />
      </ScrollView>

      <View style={[s.actions, { paddingBottom: Math.max(insets.bottom, Spacing.space4) }]}>
        <AppButton
          testID="oauth-terms-confirm-btn"
          title={AUTH_COPY.login.oauthModalConfirmButton}
          onPress={onConfirm}
          loading={submitting}
          visuallyDisabled={!consent.complete}
        />
        <TouchableOpacity
          testID="oauth-terms-cancel"
          style={s.leave}
          onPress={onLeave}
          disabled={submitting}
          accessibilityRole="button"
        >
          <Text style={s.leaveText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {AUTH_COPY.consent.leave}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const column = { width: '100%', maxWidth: AUTH_LAYOUT_THRESHOLDS.contentMaxWidth, alignSelf: 'center' } as const

const s = StyleSheet.create({
  // A sheet of its own over the sign-in page, so it paints the page's colour itself.
  page: { flex: 1, backgroundColor: Colors.page },
  content: { flexGrow: 1, justifyContent: 'center', gap: Spacing.space6, paddingHorizontal: Spacing.space4, ...column },
  brand: { alignItems: 'center', gap: Spacing.space4 },
  words: { ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'center', writingDirection: 'rtl' },
  actions: { gap: Spacing.space2, paddingHorizontal: Spacing.space4, paddingTop: Spacing.space3, ...column },
  leave: {
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  leaveText: { ...Typography.label.bold, color: Colors.cardTitle, writingDirection: 'rtl' },
})
