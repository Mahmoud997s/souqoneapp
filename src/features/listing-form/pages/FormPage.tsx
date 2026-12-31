import { useCallback, useRef } from 'react'
import { KeyboardAvoidingView, Platform, StatusBar, StyleSheet, Text, View } from 'react-native'
import { Stack } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GlassNavBar } from '../../../components/ui/GlassNavBar'
import { WizardStickyFooter } from '../../../components/ui/WizardStickyFooter'
import { WizardKeyboardScrollView } from '../../../components/wizard/WizardKeyboardScrollView'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { useWizardScrollToTop } from '../../../hooks/useWizardScrollToTop'
import { getWizardContentPaddingTop } from '../../../utils/wizardHelpers'

interface FormPageProps {
  title: string
  onBack: () => void
  /** The page scrolls back to the top when this changes. */
  scrollKey: number
  /** The buttons under the page. */
  footer: React.ReactNode
  /** Said above the buttons, such as how far an upload has got. */
  progress?: string
  children: (scrollTo: (y: number) => void) => React.ReactNode
}

/** A form's page: its header, what scrolls, and the buttons that stay under it. */
export function FormPage({ title, onBack, scrollKey, footer, progress, children }: FormPageProps) {
  const insets = useSafeAreaInsets()
  const scroll = useWizardScrollToTop(scrollKey)
  const scrollTo = useCallback((y: number) => scroll.current?.scrollTo({ y, animated: true }), [scroll])

  return (
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.fill, { paddingBottom: insets.bottom }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="dark-content" />
        <GlassNavBar title={title} paddingTop={insets.top} onBackPress={onBack} />
        <WizardKeyboardScrollView
          ref={scroll}
          style={s.fill}
          contentContainerStyle={[s.content, { paddingTop: getWizardContentPaddingTop(insets.top) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children(scrollTo)}
        </WizardKeyboardScrollView>
        <WizardStickyFooter paddingBottom={Math.max(insets.bottom, Spacing.space3)}>
          {progress ? (
            <Text testID="upload-progress-text" style={s.progress}>
              {progress}
            </Text>
          ) : null}
          <View style={s.buttons}>{footer}</View>
        </WizardStickyFooter>
      </View>
    </KeyboardAvoidingView>
  )
}

/** Where a part of the page starts, so that what is inside it can be scrolled to. */
export function useScrollWithin(scrollTo: (y: number) => void) {
  const top = useRef(0)
  return {
    onLayout: (event: { nativeEvent: { layout: { y: number } } }) => (top.current = event.nativeEvent.layout.y),
    toY: useCallback((y: number) => scrollTo(top.current + y), [scrollTo]),
  }
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: Spacing.space3, paddingBottom: 136 },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2 },
  progress: {
    ...Typography.small.bold,
    color: Colors.primaryStrong,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: Spacing.space2,
  },
})
