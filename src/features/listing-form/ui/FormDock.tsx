import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { liftShadow } from './look'

/** The buttons of a form page, floating over its foot. */
export function FormDock({ children }: React.PropsWithChildren) {
  const insets = useSafeAreaInsets()
  return (
    <View testID="form-dock" style={[s.dock, { bottom: Math.max(insets.bottom, Spacing.space3) }]}>
      {children}
    </View>
  )
}

const s = StyleSheet.create({
  dock: {
    position: 'absolute',
    start: Spacing.space3,
    end: Spacing.space3,
    flexDirection: 'row',
    gap: Spacing.space2,
    padding: Spacing.space2,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.formDock,
    ...liftShadow,
  },
})
