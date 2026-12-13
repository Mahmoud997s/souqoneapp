import React, { memo, useCallback, useEffect } from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import * as Haptics from 'expo-haptics'
import Svg, { Path } from 'react-native-svg'
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { Colors } from '../../../constants/colors'
import { BottomBarTokens } from '../../../constants/bottomBarTokens'
import { useAppReducedMotion } from '../../../utils/listing-detail/useAppReducedMotion'
import {
  CAMERA_DRAW_LOOP_MS,
  CAMERA_DRAW_STROKE_WIDTH,
  CAMERA_DRAW_VIEWBOX,
  CAMERA_STROKES,
  DASH_GAP_RATIO,
  drawingOpacity,
  pictureOpacity,
  strokeDashoffset,
  type CameraStroke,
} from './cameraDraw'

const CAMERA_PICTURE = require('../../../../assets/images/camera-add-icon.png')

/** Prototype .sq-camwrap and .sq-cam: a 48x26 slot, the camera 34 tall and lifted 10 above it. */
const SLOT_WIDTH = 48
const SLOT_HEIGHT = 26
const CAMERA_HEIGHT = 34
const CAMERA_WIDTH = 48
const CAMERA_LIFT = 10

/** Resting point of the round: the drawing is gone and the picture shows. */
const REST_PROGRESS = 0.5

const AnimatedPath = Animated.createAnimatedComponent(Path)

export interface CameraAddButtonProps {
  onPress: () => void
  testID: string
  label: string
  /**
   * The loop runs only while this is true: the bar is on screen and the app is
   * in front (plan P10). Otherwise the picture rests, still.
   */
  animate: boolean
}

const StrokePath = memo(function StrokePath({
  stroke,
  progress,
}: {
  stroke: CameraStroke
  progress: SharedValue<number>
}) {
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: strokeDashoffset(progress.value, stroke.length, stroke.from, stroke.to),
  }))
  return (
    <AnimatedPath
      d={stroke.d}
      fill="none"
      stroke={Colors.primaryBright}
      strokeWidth={CAMERA_DRAW_STROKE_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={[stroke.length, stroke.length * DASH_GAP_RATIO]}
      animatedProps={animatedProps}
    />
  )
})

/**
 * Centre "add listing" button of the smart home tab bar (prototype Dec 12,
 * plan 6.5): the camera picture with its "أضف إعلان" label, drawn in by a
 * looping line drawing. With reduced motion turned on in the phone's
 * settings the picture shows still and nothing loops.
 */
export const CameraAddButton = memo(function CameraAddButton({
  onPress,
  testID,
  label,
  animate,
}: CameraAddButtonProps) {
  const reducedMotion = useAppReducedMotion()
  const looping = animate && !reducedMotion
  const progress = useSharedValue(REST_PROGRESS)

  useEffect(() => {
    if (!looping) {
      cancelAnimation(progress)
      progress.value = REST_PROGRESS
      return
    }
    progress.value = 0
    progress.value = withRepeat(
      withTiming(1, { duration: CAMERA_DRAW_LOOP_MS, easing: Easing.linear }),
      -1,
      false,
    )
    return () => cancelAnimation(progress)
  }, [looping, progress])

  const drawingStyle = useAnimatedStyle(() => ({ opacity: drawingOpacity(progress.value) }))
  const pictureStyle = useAnimatedStyle(() => ({ opacity: pictureOpacity(progress.value) }))

  const handlePress = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    onPress()
  }, [onPress])

  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={{ top: 8, bottom: 4, left: 4, right: 4 }}
      style={({ pressed }) => [s.button, pressed && s.pressed]}
    >
      <View style={s.slot}>
        <Animated.View
          testID={`${testID}-picture`}
          pointerEvents="none"
          style={[s.camera, s.pictureShadow, pictureStyle]}
        >
          <Image source={CAMERA_PICTURE} contentFit="contain" style={s.cameraFill} />
        </Animated.View>
        {looping ? (
          <Animated.View
            testID={`${testID}-drawing`}
            pointerEvents="none"
            style={[s.camera, drawingStyle]}
          >
            <Svg width={CAMERA_WIDTH} height={CAMERA_HEIGHT} viewBox={CAMERA_DRAW_VIEWBOX}>
              {CAMERA_STROKES.map((stroke) => (
                <StrokePath key={stroke.key} stroke={stroke} progress={progress} />
              ))}
            </Svg>
          </Animated.View>
        ) : null}
      </View>
      <Text style={s.label} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  )
})

const s = StyleSheet.create({
  button: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BottomBarTokens.expandedRadius,
  },
  pressed: {
    transform: [{ translateY: 1 }, { scale: 0.92 }],
  },
  slot: {
    width: SLOT_WIDTH,
    height: SLOT_HEIGHT,
  },
  camera: {
    position: 'absolute',
    bottom: CAMERA_LIFT,
    left: (SLOT_WIDTH - CAMERA_WIDTH) / 2,
    width: CAMERA_WIDTH,
    height: CAMERA_HEIGHT,
  },
  cameraFill: {
    width: CAMERA_WIDTH,
    height: CAMERA_HEIGHT,
  },
  // Prototype: drop-shadow(0 7px 6px rgba(0,156,181,.28)) around the picture's own shape.
  pictureShadow: Platform.select({
    ios: {
      shadowColor: Colors.primary,
      shadowOffset: { width: 0, height: 7 },
      shadowOpacity: 0.28,
      shadowRadius: 3,
    },
    default: {
      filter: [{ dropShadow: { offsetX: 0, offsetY: 7, standardDeviation: 3, color: Colors.primarySoft28 } }],
    },
  }),
  label: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.primary,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
})
