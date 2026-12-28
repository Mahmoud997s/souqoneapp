import React from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  View,
  type ScrollViewProps,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Spacing } from '../../../constants/spacing'
import { WIZARD_STICKY_FOOTER_CONTENT_HEIGHT } from '../../../constants/bottomBarTokens'
import { PageTitle } from '../../../components/navigation/PageTitle'
import { WizardStickyFooter } from '../../../components/ui/WizardStickyFooter'
import { WizardKeyboardScrollView } from '../../../components/wizard/WizardKeyboardScrollView'
import { useAuthLayoutMetrics, type AuthClassMetrics } from '../model/authLayoutMetrics'

export interface AuthScreenShellProps {
  /** The page's name beside the way back (omitted on login). */
  topBarTitle?: string
  /** Optional custom back handler (defaults to `router.back()`). */
  onBackPress?: () => void
  /** Vertical placement of content in the free area (`top` on register, `center` on the short pages). */
  contentAlignment?: 'top' | 'center'
  /** Footer pinned at the bottom, outside the scroll. */
  pinnedFooter?: React.ReactNode
  /** Floating `WizardStickyFooter` content (used on register). */
  stickyFooter?: React.ReactNode
  /** ScrollView keyboardDismissMode (pass `'none'` on verify-email so dragging does not fight OTP boxes). */
  keyboardDismissMode?: ScrollViewProps['keyboardDismissMode']
  /** D-440: submit bar kept above the keyboard together with the focused input. */
  keepVisibleRef?: React.RefObject<React.ComponentRef<typeof View> | null>
  testID?: string
  children: React.ReactNode | ((metrics: AuthClassMetrics) => React.ReactNode)
}

/**
 * Single shared layout, keyboard-avoidance, safe-area, and responsive shell for the auth screens
 * (D-419 Item 4, Addendums A1a, A4, B1-B4, D4, D5).
 *
 * Built on the app's `PageTitle`, `WizardKeyboardScrollView` and `WizardStickyFooter`.
 */
export function AuthScreenShell({
  topBarTitle,
  onBackPress,
  contentAlignment = 'top',
  pinnedFooter,
  stickyFooter,
  keyboardDismissMode = 'on-drag',
  keepVisibleRef,
  testID = 'auth-screen-shell',
  children,
}: AuthScreenShellProps) {
  const insets = useSafeAreaInsets()
  const hasTopBar = Boolean(topBarTitle)
  const metrics = useAuthLayoutMetrics(hasTopBar)

  const contentPaddingTop = hasTopBar ? Spacing.space2 : insets.top + metrics.sectionGap

  const contentPaddingBottom = stickyFooter
    ? Math.max(insets.bottom, Spacing.space3) + WIZARD_STICKY_FOOTER_CONTENT_HEIGHT + Spacing.space4
    : pinnedFooter
    ? Spacing.space3
    : Math.max(insets.bottom, Spacing.space4) +
      (contentAlignment === 'center' ? metrics.opticalCenterBottomPadding : 0)

  const resolvedChildren = typeof children === 'function' ? children(metrics) : children

  return (
    <View style={s.root} testID={testID}>
      <StatusBar barStyle="dark-content" />

      {topBarTitle ? (
        <View style={{ paddingTop: insets.top }}>
          <PageTitle
            testID={`${testID}-top-bar`}
            backTestID={`${testID}-top-bar-back`}
            title={topBarTitle}
            onBack={onBackPress ?? (() => router.back())}
            size="compact"
          />
        </View>
      ) : null}

      <KeyboardAvoidingView
        testID={`${testID}-kav`}
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <WizardKeyboardScrollView
          testID={`${testID}-scroll`}
          style={s.flex}
          footerClearance={stickyFooter ? WIZARD_STICKY_FOOTER_CONTENT_HEIGHT : 0}
          keepVisibleRef={keepVisibleRef}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={keyboardDismissMode}
          bounces={false}
          alwaysBounceVertical={false}
          contentContainerStyle={[
            s.scrollContent,
            {
              paddingTop: contentPaddingTop,
              paddingBottom: contentPaddingBottom,
              paddingHorizontal: metrics.horizontalPadding,
              justifyContent: contentAlignment === 'center' ? 'center' : 'flex-start',
            },
          ]}
        >
          <View
            testID={`${testID}-column`}
            style={[s.column, { maxWidth: metrics.contentMaxWidth }]}
          >
            {resolvedChildren}
          </View>
        </WizardKeyboardScrollView>

        {pinnedFooter ? (
          <View
            testID={`${testID}-pinned-footer`}
            style={[
              s.pinnedFooter,
              {
                paddingHorizontal: metrics.horizontalPadding,
                paddingBottom: Math.max(insets.bottom, Spacing.space4),
              },
            ]}
          >
            <View style={[s.column, { maxWidth: metrics.contentMaxWidth }]}>{pinnedFooter}</View>
          </View>
        ) : null}

        {stickyFooter ? (
          <WizardStickyFooter paddingBottom={insets.bottom} testID="wizard-sticky-footer">
            {stickyFooter}
          </WizardStickyFooter>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  column: {
    width: '100%',
    alignSelf: 'center',
  },
  pinnedFooter: {
    width: '100%',
    paddingTop: Spacing.space2,
  },
})
