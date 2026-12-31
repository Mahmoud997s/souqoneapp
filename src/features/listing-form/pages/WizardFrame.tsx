import { useCallback, useRef } from 'react'
import { KeyboardAvoidingView, Platform, StatusBar, StyleSheet, Text, View } from 'react-native'
import { Stack } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AppButton } from '../../../components/ui/AppButton'
import { GlassNavBar } from '../../../components/ui/GlassNavBar'
import { WizardStickyFooter } from '../../../components/ui/WizardStickyFooter'
import { WizardKeyboardScrollView } from '../../../components/wizard/WizardKeyboardScrollView'
import { WizardStepTransition } from '../../../components/wizard/WizardStepTransition'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { useWizardScrollToTop } from '../../../hooks/useWizardScrollToTop'
import { getWizardContentPaddingTop } from '../../../utils/wizardHelpers'
import { useForm } from '../form/context'
import { StepView } from '../form/StepView'
import type { FormStep, FormValues } from '../form/types'
import { StepRail, type RailStep } from '../ui/StepRail'

export interface WizardFrameProps {
  title: string
  rail: readonly RailStep[]
  /** Counted from 1; the steps past the filled ones show `children`. */
  current: number
  steps: readonly FormStep[]
  required: (step: number, values: FormValues) => readonly string[]
  /** Shown over the step, such as where the draft is kept. */
  banner?: React.ReactNode
  children?: React.ReactNode
  submitLabel: string
  isSubmitting: boolean
  progress?: string
  onBack: () => void
  onBackTo: (step: number) => void
  onNext: () => void
}

/** The add form's page: its header, the steps' circles, the step, and the buttons under it. */
export function WizardFrame(props: WizardFrameProps) {
  const { title, rail, current, banner, onBack, onBackTo } = props
  const insets = useSafeAreaInsets()
  const scroll = useWizardScrollToTop(current)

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
          <Rail rail={rail} current={current} onBackTo={onBackTo} />
          {banner}
          <Step {...props} scroll={scroll} />
        </WizardKeyboardScrollView>
        <Footer {...props} paddingBottom={Math.max(insets.bottom, Spacing.space3)} />
      </View>
    </KeyboardAvoidingView>
  )
}

function Rail({ rail, current, onBackTo }: Pick<WizardFrameProps, 'rail' | 'current' | 'onBackTo'>) {
  const hasError = useForm().errors((state) => Object.values(state.errors).some(Boolean))
  return <StepRail steps={rail} current={current} hasError={hasError} onBackTo={onBackTo} />
}

function Step(props: WizardFrameProps & { scroll: ReturnType<typeof useWizardScrollToTop> }) {
  const { current, steps, required, children, scroll } = props
  const top = useRef(0)
  const toError = useCallback(
    (y: number) => scroll.current?.scrollTo({ y: top.current + y, animated: true }),
    [scroll],
  )
  const requiredHere = useCallback((values: FormValues) => required(current, values), [required, current])
  const step = steps[current - 1]

  return (
    <View onLayout={(event) => (top.current = event.nativeEvent.layout.y)}>
      <WizardStepTransition stepKey={current}>
        {step ? <StepView key={current} step={step} required={requiredHere} onFirstError={toError} /> : <>{children}</>}
      </WizardStepTransition>
    </View>
  )
}

function Footer(props: WizardFrameProps & { paddingBottom: number }) {
  const { rail, current, submitLabel, isSubmitting, progress, onBack, onNext, paddingBottom } = props
  const next = rail[current]
  return (
    <WizardStickyFooter paddingBottom={paddingBottom}>
      {progress ? (
        <Text testID="upload-progress-text" style={s.progress}>
          {progress}
        </Text>
      ) : null}
      <View style={s.buttons}>
        {current > 1 ? <AppButton title="السابق" variant="glass" size="sm" onPress={onBack} style={s.back} /> : null}
        <View style={s.fill}>
          <AppButton
            testID="wizard-next-btn"
            title={next ? `التالي: ${next.name}` : submitLabel}
            size="sm"
            onPress={onNext}
            loading={isSubmitting}
            disabled={isSubmitting}
          />
        </View>
      </View>
    </WizardStickyFooter>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: Spacing.space3, paddingBottom: 136 },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2 },
  back: { minWidth: 80 },
  progress: {
    ...Typography.small.bold,
    color: Colors.primaryStrong,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: Spacing.space2,
  },
})
