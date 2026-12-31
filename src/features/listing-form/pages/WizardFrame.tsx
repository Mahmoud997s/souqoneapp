import { useForm } from '../form/context'
import type { FormStep, FormValues } from '../form/types'
import { FormButton } from '../ui/FormButton'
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
  /** At the header's end, such as that the draft is kept. */
  barEnd?: React.ReactNode
  /** Under the step, such as starting over. */
  below?: React.ReactNode
  children?: React.ReactNode
  submitLabel: string
  isSubmitting: boolean
  onBack: () => void
  onBackTo: (step: number) => void
  onNext: () => void
}

/** The add form's page: the steps' circles, the step, and the buttons to move between them. */
export function WizardFrame(props: WizardFrameProps) {
  const { title, rail, current, steps, required, barEnd, below, children, onBack, onBackTo } = props

  return (
    <FormPage
      title={title}
      onBack={onBack}
      barEnd={barEnd}
      top={<Rail rail={rail} current={current} onBackTo={onBackTo} />}
      scrollKey={current}
      footer={<Buttons {...props} />}
    >
      {(scrollTo) => (
        <>
          <StepSection number={current} step={steps[current - 1]} required={required} scrollTo={scrollTo}>
            {children}
          </StepSection>
          {below}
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
      {current > 1 ? <FormButton testID="wizard-prev-btn" title="السابق" variant="plain" icon="chevron-forward" onPress={onBack} /> : null}
      <FormButton
        testID="wizard-next-btn"
        title={next ? `التالي: ${next.name}` : submitLabel}
        endIcon={next ? 'chevron-back' : 'checkmark'}
        onPress={onNext}
        loading={isSubmitting}
        disabled={isSubmitting}
        grow
      />
    </>
  )
}
