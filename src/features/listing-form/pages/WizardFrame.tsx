import { StyleSheet, View } from 'react-native'
import { AppButton } from '../../../components/ui/AppButton'
import { Spacing } from '../../../constants/spacing'
import { useForm } from '../form/context'
import type { FormStep, FormValues } from '../form/types'
import { StepRail, type RailStep } from '../ui/StepRail'
import { FormPage } from './FormPage'
import { StepSection } from './StepSection'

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

/** The add form's page: the steps' circles, the step, and the buttons to move between them. */
export function WizardFrame(props: WizardFrameProps) {
  const { title, rail, current, steps, required, banner, children, progress, onBack, onBackTo } = props

  return (
    <FormPage title={title} onBack={onBack} scrollKey={current} progress={progress} footer={<Buttons {...props} />}>
      {(scrollTo) => (
        <>
          <Rail rail={rail} current={current} onBackTo={onBackTo} />
          {banner}
          <StepSection number={current} step={steps[current - 1]} required={required} scrollTo={scrollTo}>
            {children}
          </StepSection>
        </>
      )}
    </FormPage>
  )
}

function Rail({ rail, current, onBackTo }: Pick<WizardFrameProps, 'rail' | 'current' | 'onBackTo'>) {
  const hasError = useForm().errors((state) => Object.values(state.errors).some(Boolean))
  return <StepRail steps={rail} current={current} hasError={hasError} onBackTo={onBackTo} />
}

function Buttons({ rail, current, submitLabel, isSubmitting, onBack, onNext }: WizardFrameProps) {
  const next = rail[current]
  return (
    <>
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
    </>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  back: { minWidth: Spacing.touch * 2 },
})
