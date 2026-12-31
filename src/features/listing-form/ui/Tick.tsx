import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'

/** The mark on a chosen card, in its far top corner. */
export function Tick({ size }: { size: number }) {
  return (
    <View style={[s.tick, { width: size, height: size, borderRadius: size / 2 }, size < 20 && s.small]}>
      <Ionicons name="checkmark" size={size - 8} color={Colors.white} />
    </View>
  )
}

const s = StyleSheet.create({
  tick: {
    position: 'absolute',
    top: Spacing.space2,
    end: Spacing.space2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryStrong,
  },
  small: { top: 5, end: 5 },
})
