import { Pressable, StyleSheet, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { roundShadow } from '../../../constants/shadows'

interface ToggleProps {
  testID: string
  label: string
  value: boolean
  onChange: (value: boolean) => void
}

/** The forms' switch, at the size their prototype draws it: the phone's own is another shape. */
export function Toggle({ testID, label, value, onChange }: ToggleProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      hitSlop={8}
      onPress={() => onChange(!value)}
      style={[s.track, value && s.trackOn]}
    >
      <View style={[s.knob, value && s.knobOn]} />
    </Pressable>
  )
}

const s = StyleSheet.create({
  track: { width: 50, height: 30, borderRadius: 15, padding: 3, backgroundColor: Colors.browseSwitchOff },
  trackOn: { backgroundColor: Colors.primaryStrong },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.white, ...roundShadow },
  // The knob starts at the start, the right in the app's layout, and goes to the end when on.
  knobOn: { alignSelf: 'flex-end' },
})
