import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { IconName } from '../form/types'

export interface RailStep {
  name: string
  icon: IconName
}

/** The step that follows a form's own: a look over the whole ad. */
export const REVIEW_STEP: RailStep = { name: 'المراجعة', icon: 'eye' }

interface StepRailProps {
  steps: readonly RailStep[]
  /** Counted from 1. */
  current: number
  hasError: boolean
  /** Only a step already passed can be gone back to. */
  onBackTo: (step: number) => void
}

export function StepRail({ steps, current, hasError, onBackTo }: StepRailProps) {
  return (
    <View style={s.rail} accessibilityLabel="خطوات الإعلان">
      {steps.map((step, index) => (
        <Node
          key={step.name}
          step={step}
          number={index + 1}
          current={current}
          isBad={hasError && index + 1 === current}
          isCrowded={steps.length > 5}
          onBackTo={onBackTo}
        />
      ))}
    </View>
  )
}

interface NodeProps {
  step: RailStep
  number: number
  current: number
  isBad: boolean
  /** More than five steps draw smaller. */
  isCrowded: boolean
  onBackTo: (step: number) => void
}

function Node({ step, number, current, isBad, isCrowded, onBackTo }: NodeProps) {
  const isDone = number < current
  const isCurrent = number === current
  const icon: IconName = isBad ? 'alert' : isDone ? 'check' : step.icon
  const ink = isBad ? Colors.error : isCurrent ? Colors.white : isDone ? Colors.primaryStrong : Colors.formIconRest
  return (
    <Pressable
      testID={`rail-step-${number}`}
      accessibilityRole="button"
      accessibilityLabel={step.name}
      accessibilityState={{ selected: isCurrent, disabled: !isDone }}
      disabled={!isDone}
      onPress={() => onBackTo(number)}
      // Each line reaches back into the step before, which has to stay over it.
      style={[s.node, { zIndex: -number }]}
    >
      {number > 1 ? <View style={[s.line, isCrowded && s.lineSmall, (isDone || isCurrent) && s.linePassed]} /> : null}
      <View style={[s.circle, isCrowded && s.circleSmall, isDone && s.circleDone, isCurrent && s.circleCurrent, isBad && s.circleBad]}>
        <FormIcon name={icon} size={18} stroke={isDone && !isBad ? 2.6 : 2} color={ink} />
      </View>
      <Text style={[s.name, isCurrent && s.nameCurrent, isCrowded && (isCurrent ? s.nameSmallCurrent : s.nameSmall)]} numberOfLines={1}>
        {step.name}
      </Text>
    </Pressable>
  )
}

const CIRCLE = 38
const CIRCLE_SMALL = 34

const s = StyleSheet.create({
  rail: { flexDirection: 'row', paddingHorizontal: 14, paddingTop: 2, paddingBottom: Spacing.space2 },
  node: { flex: 1, alignItems: 'center', gap: 3, minHeight: 62 },
  line: { position: 'absolute', top: CIRCLE / 2 - 1, end: '50%', width: '100%', height: 2, backgroundColor: Colors.homeEdge },
  lineSmall: { top: CIRCLE_SMALL / 2 - 1 },
  linePassed: { backgroundColor: Colors.primaryStrong },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  circleSmall: { width: CIRCLE_SMALL, height: CIRCLE_SMALL, borderRadius: CIRCLE_SMALL / 2 },
  circleDone: { borderColor: Colors.primaryStrong },
  circleCurrent: {
    borderColor: Colors.white,
    backgroundColor: Colors.primaryStrong,
    transform: [{ scale: 1.04 }],
    boxShadow: `0px 0px 0px 2px ${Colors.primary}, 0px 6px 14px ${Colors.formGlow}`,
  },
  circleBad: { borderColor: Colors.error, backgroundColor: Colors.dangerBg, boxShadow: 'none' },
  name: { ...Typography.tiny.bold, color: Colors.cardSecondary },
  nameSmall: { ...Typography.micro.bold },
  nameSmallCurrent: { ...Typography.micro.heavy },
  nameCurrent: { ...Typography.tiny.heavy, color: Colors.primaryStrong },
})
