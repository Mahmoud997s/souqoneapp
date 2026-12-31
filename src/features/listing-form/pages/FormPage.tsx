import { useCallback, useRef } from 'react'
import { KeyboardAvoidingView, Platform, StatusBar, StyleSheet, View } from 'react-native'
import { Stack } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WizardKeyboardScrollView } from '../../../components/wizard/WizardKeyboardScrollView'
import { Spacing } from '../../../constants/spacing'
import { useWizardScrollToTop } from '../../../hooks/useWizardScrollToTop'
import { FormBar } from '../ui/FormBar'
import { FormDock } from '../ui/FormDock'

interface FormPageProps {
  title: string
  onBack: () => void
  /** At the header's end. */
  barEnd?: React.ReactNode
  /** Stays under the header while the page scrolls, such as the steps. */
  top?: React.ReactNode
  /** The page scrolls back to the top when this changes. */
  scrollKey: number
  /** The buttons over the page's foot. */
  footer: React.ReactNode
  children: (scrollTo: (y: number) => void) => React.ReactNode
}

/** A form's page: its header, what scrolls, and the buttons that stay over its foot. */
export function FormPage({ title, onBack, barEnd, top, scrollKey, footer, children }: FormPageProps) {
  const insets = useSafeAreaInsets()
  const scroll = useWizardScrollToTop(scrollKey)
  const scrollTo = useCallback((y: number) => scroll.current?.scrollTo({ y, animated: true }), [scroll])

  return (
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.fill}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="dark-content" />
        <FormBar title={title} onBack={onBack} end={barEnd} />
        {top}
        <WizardKeyboardScrollView
          ref={scroll}
          style={s.fill}
          contentContainerStyle={[s.content, { paddingBottom: DOCK_ROOM + insets.bottom }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children(scrollTo)}
        </WizardKeyboardScrollView>
        <FormDock>{footer}</FormDock>
      </View>
    </KeyboardAvoidingView>
  )
}

/** Room under the last thing on the page for the floating buttons. */
const DOCK_ROOM = 96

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
  content: { paddingHorizontal: 14, paddingTop: 6, gap: Spacing.space3 },
})
