import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { IconName } from '../form/types'

export interface RailStep {
  name: string
  icon: IconName
}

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
  onBackTo: (step: number) => void
}

function Node({ step, number, current, isBad, onBackTo }: NodeProps) {
  const isDone = number < current
  const isCurrent = number === current
  const icon: IconName = isBad ? 'alert' : isDone ? 'checkmark' : step.icon
  return (
    <Pressable
      testID={`rail-step-${number}`}
      accessibilityRole="button"
      accessibilityLabel={step.name}
      accessibilityState={{ selected: isCurrent, disabled: !isDone }}
      disabled={!isDone}
      onPress={() => onBackTo(number)}
      style={s.node}
    >
      {number > 1 ? <View style={[s.line, (isDone || isCurrent) && s.linePassed]} /> : null}
      <View style={[s.circle, isDone && s.circleDone, isCurrent && s.circleCurrent, isBad && s.circleBad]}>
        <Ionicons name={icon} size={17} color={isBad ? Colors.error : isCurrent ? Colors.white : isDone ? Colors.primaryStrong : Colors.textMuted} />
      </View>
      <Text style={[s.name, isCurrent && s.nameCurrent]} numberOfLines={1}>
        {step.name}
      </Text>
    </Pressable>
  )
}

const CIRCLE = 36

const s = StyleSheet.create({
  rail: { flexDirection: 'row', paddingBottom: Spacing.space2 },
  node: { flex: 1, alignItems: 'center', gap: Spacing.space1, minHeight: Spacing.touch },
  line: {
    position: 'absolute',
    top: CIRCLE / 2 - 1,
    end: '50%',
    width: '100%',
    height: 2,
    backgroundColor: Colors.homeEdge,
  },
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
  circleDone: { borderColor: Colors.primaryStrong },
  circleCurrent: { borderColor: Colors.primaryStrong, backgroundColor: Colors.primaryStrong },
  circleBad: { borderColor: Colors.error, backgroundColor: Colors.dangerBg },
  name: { ...Typography.tiny.bold, color: Colors.textMuted },
  nameCurrent: { color: Colors.primaryStrong },
})
