import { type ComponentProps } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { GlassSurface, type GlassSupport } from './glassSupport'
import { BottomBarTokens } from '../../constants/bottomBarTokens'
import { Colors } from '../../constants/colors'
import { PublicProfileTokens } from '../../constants/publicProfileTokens'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'
import { PressHaptics } from '../../utils/pressHaptics'

type IoniconName = ComponentProps<typeof Ionicons>['name']

export interface FloatingGlassTopBarTrailingAction {
  icon: IoniconName
  onPress: () => void
  accessibilityLabel: string
  testID?: string
}

export interface FloatingGlassTopBarProps {
  title: string
  topInset: number
  onBack: () => void
  trailingAction?: FloatingGlassTopBarTrailingAction
  support?: GlassSupport
  backAccessibilityLabel?: string
  testID?: string
  surfaceTestID?: string
  backTestID?: string
  spacerTestID?: string
}

export const FLOATING_TOP_BAR_HEIGHT = PublicProfileTokens.topBarSize
export const FLOATING_TOP_BAR_RADIUS = PublicProfileTokens.topBarRadius
export const FLOATING_TOP_BAR_TOP_OFFSET = PublicProfileTokens.topBarTopOffset
/** Vertical height occupied below `topInset` (8pt offset + 44pt pill = 52pt). */
export const FLOATING_TOP_BAR_OCCUPIED_HEIGHT =
  FLOATING_TOP_BAR_TOP_OFFSET + FLOATING_TOP_BAR_HEIGHT
const FLOATING_TOP_BAR_CONTENT_GAP = Spacing.space3

export const FLOATING_BACK_BUTTON_VISUAL_SIZE = PublicProfileTokens.topBarBackVisualSize
export const FLOATING_BACK_BUTTON_HIT_SIZE = 46
const FLOATING_BACK_BUTTON_RADIUS = FLOATING_BACK_BUTTON_VISUAL_SIZE / 2

export interface FloatingGlassBackButtonProps {
  topInset: number
  onPress: () => void
  support?: GlassSupport
  accessibilityLabel?: string
  testID?: string
  visualTestID?: string
  surfaceTestID?: string
}

/** Top padding for scroll content placed beneath `FloatingGlassTopBar`. */
export function getFloatingTopBarContentPaddingTop(topInset: number): number {
  return topInset + FLOATING_TOP_BAR_OCCUPIED_HEIGHT + FLOATING_TOP_BAR_CONTENT_GAP
}

/**
 * Standalone circular floating glass back button (38pt visual disc inside a 46pt hit target),
 * reusing the same glass wash, shadow, and inset tokens as `FloatingGlassTopBar` (D-422 A1).
 */
export function FloatingGlassBackButton({
  topInset,
  onPress,
  support,
  accessibilityLabel = 'رجوع',
  testID = 'floating-glass-back-button',
  visualTestID = `${testID}-visual`,
  surfaceTestID = `${testID}-surface`,
}: FloatingGlassBackButtonProps) {
  return (
    <Pressable
      testID={testID}
      style={[s.floatingBackHitArea, { top: topInset + FLOATING_TOP_BAR_TOP_OFFSET }]}
      onPress={onPress}
      onPressIn={PressHaptics.button}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <View style={s.floatingBackShadow}>
        <View testID={visualTestID} style={s.floatingBackVisual}>
          <GlassSurface
            testID={surfaceTestID}
            variant="surface"
            borderRadius={FLOATING_BACK_BUTTON_RADIUS}
            noBorder
            washColor={Colors.white}
            washOpacity={PublicProfileTokens.topBarWashOpacity}
            support={support}
          />
          <Ionicons name="arrow-forward-outline" size={18} color={Colors.text} />
        </View>
      </View>
    </Pressable>
  )
}

/**
 * Shared floating rounded glass top bar (44pt height, radius 22, 38pt back button with hitSlop 3,
 * centered title, optional trailing action or 38pt mirrored spacer).
 * Reused by `PublicProfileTopBar` (seller profile) and `AuthScreenShell` (auth screens).
 */
export function FloatingGlassTopBar({
  title,
  topInset,
  onBack,
  trailingAction,
  support,
  backAccessibilityLabel = 'رجوع',
  testID = 'floating-glass-top-bar',
  surfaceTestID = `${testID}-surface`,
  backTestID = `${testID}-back`,
  spacerTestID = `${testID}-spacer`,
}: FloatingGlassTopBarProps) {
  return (
    <View testID={testID} style={[s.bar, { top: topInset + FLOATING_TOP_BAR_TOP_OFFSET }]}>
      <GlassSurface
        testID={surfaceTestID}
        variant="surface"
        borderRadius={FLOATING_TOP_BAR_RADIUS}
        noBorder
        washColor={Colors.white}
        washOpacity={PublicProfileTokens.topBarWashOpacity}
        support={support}
      />
      <Pressable
        testID={backTestID}
        style={s.iconButton}
        onPress={onBack}
        onPressIn={PressHaptics.button}
        accessibilityRole="button"
        accessibilityLabel={backAccessibilityLabel}
        hitSlop={3}
      >
        <Ionicons name="arrow-forward-outline" size={18} color={Colors.text} />
      </Pressable>
      <Text style={s.title} numberOfLines={1}>
        {title}
      </Text>
      {trailingAction ? (
        <Pressable
          testID={trailingAction.testID}
          style={s.iconButton}
          onPress={trailingAction.onPress}
          onPressIn={PressHaptics.button}
          accessibilityRole="button"
          accessibilityLabel={trailingAction.accessibilityLabel}
          hitSlop={3}
        >
          <Ionicons name={trailingAction.icon} size={18} color={Colors.text} />
        </Pressable>
      ) : (
        <View style={s.spacer} testID={spacerTestID} />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  bar: {
    position: 'absolute',
    start: Spacing.space4,
    end: Spacing.space4,
    height: FLOATING_TOP_BAR_HEIGHT,
    borderRadius: FLOATING_TOP_BAR_RADIUS,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
    ...BottomBarTokens.shadow,
  },
  iconButton: {
    width: PublicProfileTokens.topBarBackVisualSize,
    height: PublicProfileTokens.topBarBackVisualSize,
    borderRadius: FLOATING_TOP_BAR_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  title: {
    position: 'absolute',
    start: 0,
    end: 0,
    textAlign: 'center',
    ...Typography.lead.bold,
    color: Colors.text,
    writingDirection: 'rtl',
  },
  spacer: {
    width: PublicProfileTokens.topBarBackVisualSize,
    height: PublicProfileTokens.topBarBackVisualSize,
  },
  floatingBackHitArea: {
    position: 'absolute',
    start: Spacing.space4,
    width: FLOATING_BACK_BUTTON_HIT_SIZE,
    height: FLOATING_BACK_BUTTON_HIT_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  floatingBackShadow: {
    width: FLOATING_BACK_BUTTON_VISUAL_SIZE,
    height: FLOATING_BACK_BUTTON_VISUAL_SIZE,
    borderRadius: FLOATING_BACK_BUTTON_RADIUS,
    ...BottomBarTokens.shadow,
  },
  floatingBackVisual: {
    width: FLOATING_BACK_BUTTON_VISUAL_SIZE,
    height: FLOATING_BACK_BUTTON_VISUAL_SIZE,
    borderRadius: FLOATING_BACK_BUTTON_RADIUS,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.slateSoftBorder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
