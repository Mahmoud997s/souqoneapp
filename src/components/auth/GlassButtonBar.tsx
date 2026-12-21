import React, { forwardRef } from 'react'
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { GlassSurface } from '../navigation/GlassSurface'

export interface GlassButtonBarProps {
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

const BAR_PADDING = Spacing.space1
const BAR_RADIUS = Radius.lg
const BAR_WASH_OPACITY = 0.72
/** D-420 Item 2: hairline stroke (~0.5pt) with lighter cool-neutral border token than Colors.border. */
export const GLASS_BUTTON_BAR_BORDER_WIDTH = StyleSheet.hairlineWidth
export const GLASS_BUTTON_BAR_BORDER_COLOR = Colors.slateSoftBorder

/**
 * Reusable thin glass capsule wrapping primary and secondary auth buttons (D-419 Item 2 / D-420 Item 2).
 * Built on `GlassSurface` with explicit `washColor` and `washOpacity`, zero opacity < 1 ancestors,
 * 4pt capsule padding (`Spacing.space1`), `Radius.lg` (16 = inner `Radius.md` 12 + 4pt padding),
 * hairline border (`Colors.slateSoftBorder`), and very light elevation shadow.
 */
export const GlassButtonBar = forwardRef<React.ComponentRef<typeof View>, GlassButtonBarProps>(function GlassButtonBar(
  { children, style, testID = 'glass-button-bar' },
  ref
) {
  return (
    <View ref={ref} collapsable={false} testID={testID} style={[s.outer, style]}>
      <GlassSurface
        testID={`${testID}-surface`}
        variant="surface"
        borderRadius={BAR_RADIUS}
        washColor={Colors.white}
        washOpacity={BAR_WASH_OPACITY}
        noBorder
      />
      <View style={s.inner}>{children}</View>
    </View>
  )
})

const s = StyleSheet.create({
  outer: {
    borderRadius: BAR_RADIUS,
    borderWidth: GLASS_BUTTON_BAR_BORDER_WIDTH,
    borderColor: GLASS_BUTTON_BAR_BORDER_COLOR,
    backgroundColor: Colors.transparent,
    overflow: 'hidden',
    padding: BAR_PADDING,
    ...Platform.select({
      ios: {
        shadowColor: Colors.primaryDark,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  inner: {
    width: '100%',
  },
})
