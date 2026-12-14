import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput } from 'react-native'
import Animated, { useAnimatedProps, useFrameCallback, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors } from '../../../constants/colors'
import { FPS_WINDOW_MS, fpsLabel, fpsOf, pushFps } from './fpsWindows'

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput)
const UI_FAILED_LABEL = 'UI !'

/**
 * Owner-only FPS counter (see perfHudAccess).
 *
 * UI: frames are counted, and the line is written, on the UI thread (a frame
 * callback and the text prop of a read-only field), so the number keeps moving
 * and stays true while JavaScript is busy or frozen.
 * JS: frames are counted with requestAnimationFrame and shown through React
 * twice a second, so a frozen JS thread shows as a JS number that stops.
 * Tap to clear "lowest".
 */
export function PerfFpsOverlay() {
  const insets = useSafeAreaInsets()

  const uiHistory = useSharedValue<number[]>([])
  const uiFrames = useSharedValue(0)
  const uiStart = useSharedValue(-1)
  /** Set if the counter's own UI code ever throws: it then stops and shows "UI !". */
  const uiFailed = useSharedValue(false)
  // The UI thread runs every frame callback and animation from one queue, and an
  // error thrown there stops that queue for the whole app (animations freeze).
  // This counter is a diagnostic, so it must never be the one that throws.
  useFrameCallback((frame) => {
    'worklet'
    if (uiFailed.value) return
    try {
      const now = frame.timestamp
      if (uiStart.value < 0) {
        uiStart.value = now
        uiFrames.value = 0
        return
      }
      uiFrames.value += 1
      const elapsed = now - uiStart.value
      if (elapsed >= FPS_WINDOW_MS) {
        uiHistory.value = pushFps(uiHistory.value, fpsOf(uiFrames.value, elapsed))
        uiStart.value = now
        uiFrames.value = 0
      }
    } catch {
      uiFailed.value = true
    }
  })
  const uiProps = useAnimatedProps(() => {
    let text = UI_FAILED_LABEL
    if (!uiFailed.value) {
      try {
        text = fpsLabel('UI', uiHistory.value)
      } catch {
        text = UI_FAILED_LABEL
      }
    }
    return { text, defaultValue: text } as never
  })

  const [js, setJs] = useState<number[]>([])
  const jsFrames = useRef(0)
  useEffect(() => {
    let start = -1
    let id = requestAnimationFrame(function tick(now) {
      if (start < 0) start = now
      else {
        jsFrames.current += 1
        const elapsed = now - start
        if (elapsed >= FPS_WINDOW_MS) {
          const fps = fpsOf(jsFrames.current, elapsed)
          setJs((h) => pushFps(h, fps))
          start = now
          jsFrames.current = 0
        }
      }
      id = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(id)
  }, [])

  const reset = useCallback(() => {
    uiHistory.value = []
    uiFailed.value = false
    uiStart.value = -1
    setJs([])
  }, [uiHistory, uiFailed, uiStart])

  return (
    <Pressable
      onPress={reset}
      style={[s.box, { top: insets.top + 4 }]}
      testID="perf-fps-overlay"
      accessibilityRole="button"
      accessibilityLabel="FPS"
    >
      <AnimatedTextInput
        testID="perf-fps-ui"
        editable={false}
        pointerEvents="none"
        underlineColorAndroid="transparent"
        defaultValue={fpsLabel('UI', [])}
        animatedProps={uiProps}
        style={[s.line, s.field]}
      />
      <Text style={s.line} testID="perf-fps-js">
        {fpsLabel('JS', js)}
      </Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  box: {
    position: 'absolute',
    left: 8,
    zIndex: 1000,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Colors.textMuted,
  },
  line: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.white,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  // A read-only field draws like the Text line under it.
  field: { padding: 0, margin: 0, minWidth: 92 },
})
