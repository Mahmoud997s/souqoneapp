import { StyleSheet, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'

/** The mark on a chosen card, in its far top corner. */
export function Tick({ size }: { size: number }) {
  return (
    <View style={[s.tick, { width: size, height: size, borderRadius: size / 2 }, size < 20 && s.small]}>
      <FormIcon name="check" size={size < 20 ? 10 : 12} stroke={size < 20 ? 3.4 : 3} color={Colors.white} />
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
