import { useCallback } from 'react'
import { View } from 'react-native'
import { WizardStepTransition } from '../../../components/wizard/WizardStepTransition'
import { StepView } from '../form/StepView'
import type { FormStep, FormValues } from '../form/types'
import { useScrollWithin } from './FormPage'

interface StepSectionProps {
  /** Counted from 1. */
  number: number
  /** Absent past the filled steps, where `children` is shown. */
  step?: FormStep
  required: (step: number, values: FormValues) => readonly string[]
  scrollTo: (y: number) => void
  children?: React.ReactNode
}

/** One step of a definition on a page, scrolling to what is wrong in it. */
export function StepSection({ number, step, required, scrollTo, children }: StepSectionProps) {
  const { onLayout, toY } = useScrollWithin(scrollTo)
  const requiredHere = useCallback((values: FormValues) => required(number, values), [required, number])

  return (
    <View onLayout={onLayout}>
      <WizardStepTransition stepKey={number}>
        {step ? <StepView key={number} step={step} required={requiredHere} onFirstError={toY} /> : <>{children}</>}
      </WizardStepTransition>
    </View>
  )
}
