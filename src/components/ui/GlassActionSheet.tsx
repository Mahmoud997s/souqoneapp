import React, { useEffect } from 'react'
import {
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import {
  useToastStore,
  type ActionSheetAnchor,
  type ActionSheetOption,
} from '../../store/toastStore'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Radius } from '../../constants/radius'
import { Shadows } from '../../constants/shadows'
import { RTLText } from '../../constants/rtl'
import { useAppReducedMotion } from '../../utils/listing-detail/useAppReducedMotion'
import {
  computePopoverPlacement,
  POPOVER_VERTICAL_PADDING,
} from './popoverPlacement'

export { computePopoverPlacement }

type IoniconName = React.ComponentProps<typeof Ionicons>['name']

const POPOVER_RADIUS = 22
const POPOVER_ANIM_MS = 160
const POPOVER_INITIAL_SCALE = 0.92

export interface GlassActionSheetProps {
  visible: boolean
  title?: string
  subtitle?: string
  options: ActionSheetOption[]
  cancelLabel?: string
  onClose: () => void
  anchor?: ActionSheetAnchor
  testID?: string
}

export function GlassActionSheet({
  visible,
  title,
  subtitle,
  options,
  cancelLabel = 'إلغاء',
  onClose,
  anchor,
  testID = 'glass-action-sheet',
}: GlassActionSheetProps) {
  const insets = useSafeAreaInsets()
  const { width: windowWidth, height: windowHeight } = useWindowDimensions()
  const hasActiveDecision = useToastStore((s) => Boolean(s.activeDecision))
  const isReducedMotion = useAppReducedMotion()
  const isPopover = Boolean(anchor)

  const progress = useSharedValue(isPopover && !isReducedMotion ? 0 : 1)

  useEffect(() => {
    if (!visible) return
    if (!isPopover || isReducedMotion) {
      progress.value = 1
      return
    }
    progress.value = 0
    progress.value = withTiming(1, { duration: POPOVER_ANIM_MS })
  }, [isPopover, isReducedMotion, progress, visible])

  const popoverAnimStyle = useAnimatedStyle(() => {
    const scale = POPOVER_INITIAL_SCALE + (1 - POPOVER_INITIAL_SCALE) * progress.value
    return {
      opacity: progress.value,
      transform: [{ scale }],
    }
  })

  useEffect(() => {
    if (!visible || hasActiveDecision) return
    const sub = BackHandler?.addEventListener?.('hardwareBackPress', () => {
      onClose()
      return true
    })
    return () => {
      sub?.remove?.()
    }
  }, [hasActiveDecision, onClose, visible])

  if (!visible) {
    return null
  }

  const handleOptionPress = (option: ActionSheetOption) => {
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    } catch {
      // Ignore haptics errors on unsupported devices/environments
    }
    onClose()
    option.onPress?.()
  }

  const handleCancelPress = () => {
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    } catch {
      // Ignore haptics errors on unsupported devices/environments
    }
    onClose()
  }

  const renderOptions = () => (
    <View style={s.optionsList}>
      {options.map((opt, idx) => {
        const isDestructive = opt.style === 'destructive'
        const showDivider = idx > 0
        return (
          <React.Fragment key={`${opt.text}-${idx}`}>
            {showDivider ? <View style={s.divider} /> : null}
            <Pressable
              testID={opt.testID ?? `${testID}-option-${idx}`}
              accessibilityRole="button"
              accessibilityLabel={opt.text}
              onPress={() => handleOptionPress(opt)}
              style={({ pressed }) => [
                s.rowBtn,
                pressed
                  ? isDestructive
                    ? s.rowBtnDestructivePressed
                    : s.rowBtnPressed
                  : null,
              ]}
            >
              {Boolean(opt.icon) && (
                <Ionicons
                  name={opt.icon as IoniconName}
                  size={19}
                  color={isDestructive ? Colors.error : Colors.primary}
                />
              )}
              <Text
                style={[
                  s.rowTxt,
                  isDestructive ? s.rowTxtDestructive : s.rowTxtDefault,
                ]}
                numberOfLines={2}
              >
                {opt.text}
              </Text>
            </Pressable>
          </React.Fragment>
        )
      })}
    </View>
  )

  if (isPopover) {
    const placement = computePopoverPlacement({
      anchor,
      optionCount: options.length,
      windowWidth,
      windowHeight,
      insets,
    })

    return (
      <View
        testID={`${testID}-overlay`}
        accessibilityViewIsModal
        style={s.overlay}
        pointerEvents="box-none"
      >
        <Pressable
          testID={`${testID}-scrim`}
          style={[s.scrim, s.scrimPopover]}
          onPress={handleCancelPress}
          accessibilityLabel="إغلاق القائمة"
        />

        <Animated.View
          testID={testID}
          style={[
            s.popoverCard,
            {
              top: placement.top,
              left: placement.left,
              width: placement.width,
            },
            popoverAnimStyle,
          ]}
        >
          <View testID={`${testID}-popover-inner`} style={s.popoverInner}>
            {renderOptions()}
          </View>
        </Animated.View>
      </View>
    )
  }

  return (
    <View
      testID={`${testID}-overlay`}
      accessibilityViewIsModal
      style={[s.overlay, s.overlaySheet]}
      pointerEvents="box-none"
    >
      <Pressable
        testID={`${testID}-scrim`}
        style={[s.scrim, s.scrimSheet]}
        onPress={handleCancelPress}
        accessibilityLabel="إغلاق القائمة"
      />

      <View
        testID={testID}
        style={[
          s.sheet,
          { paddingBottom: Math.max(insets.bottom, Spacing.space4) },
        ]}
      >
        <View style={s.handleBar} />

        {Boolean(title) && (
          <Text testID={`${testID}-title`} style={s.title} numberOfLines={2}>
            {title}
          </Text>
        )}
        {Boolean(subtitle) && (
          <Text testID={`${testID}-subtitle`} style={s.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        )}

        <View style={s.sheetOptionsCard}>{renderOptions()}</View>

        <TouchableOpacity
          testID={`${testID}-cancel-btn`}
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
          activeOpacity={0.78}
          onPress={handleCancelPress}
          style={s.cancelBtn}
        >
          <Text style={s.cancelTxt} numberOfLines={1}>
            {cancelLabel}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

export function GlassActionSheetHost() {
  const activeSheet = useToastStore((s) => s.activeSheet)
  const hideActionSheet = useToastStore((s) => s.hideActionSheet)

  if (!activeSheet) {
    return null
  }

  return (
    <GlassActionSheet
      visible
      title={activeSheet.title}
      subtitle={activeSheet.subtitle}
      options={activeSheet.options}
      cancelLabel={activeSheet.cancelLabel}
      anchor={activeSheet.anchor}
      onClose={() => hideActionSheet(true)}
    />
  )
}

const s = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99998,
  },
  overlaySheet: {
    justifyContent: 'flex-end',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  scrimPopover: {
    backgroundColor: Colors.scrimDark20,
  },
  scrimSheet: {
    backgroundColor: Colors.scrimDark35,
  },
  popoverCard: {
    position: 'absolute',
    borderRadius: POPOVER_RADIUS,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.primarySoft30,
    ...Shadows.popover,
  },
  popoverInner: {
    borderRadius: POPOVER_RADIUS - 1,
    paddingVertical: POPOVER_VERTICAL_PADDING,
    overflow: 'hidden',
  },
  sheet: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.primarySoft30,
    paddingHorizontal: Spacing.space4,
    paddingTop: Spacing.space2,
    ...Shadows.card2,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.slateBorderStrong,
    alignSelf: 'center',
    marginBottom: Spacing.space3,
  },
  title: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 15,
    lineHeight: 22,
    color: Colors.text,
    textAlign: 'left',
    ...RTLText,
    marginBottom: Spacing.space3,
  },
  // Sits close to the title: takes back most of the title's own space under it.
  subtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.cardSecondary,
    textAlign: 'left',
    ...RTLText,
    marginTop: -Spacing.space3,
    marginBottom: Spacing.space3,
  },
  sheetOptionsCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  optionsList: {},
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.slateBorder,
  },
  rowBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space3,
    gap: Spacing.space3,
    backgroundColor: Colors.transparent,
  },
  rowBtnPressed: {
    backgroundColor: Colors.primarySoft12,
  },
  rowBtnDestructivePressed: {
    backgroundColor: Colors.errorSoft06,
  },
  rowTxt: {
    flex: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'left',
    ...RTLText,
  },
  rowTxtDefault: {
    color: Colors.text,
  },
  rowTxtDestructive: {
    color: Colors.error,
  },
  cancelBtn: {
    minHeight: 48,
    marginTop: Spacing.space3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.primarySoft30,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space3,
  },
  cancelTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.primaryDeep,
    textAlign: 'center',
    ...RTLText,
  },
})
