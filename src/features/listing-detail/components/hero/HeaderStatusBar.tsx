import React, { useState } from 'react'
import { StatusBar } from 'react-native'
import { useIsFocused } from 'expo-router'
import { runOnJS, useAnimatedReaction, type SharedValue } from 'react-native-reanimated'

/**
 * White status bar text over the photo, dark once the white bar is up. Only this component is drawn again
 * when the two change places.
 */
export function HeaderStatusBar({ fold, overPhoto }: { fold: SharedValue<number>; overPhoto: boolean }) {
  const focused = useIsFocused()
  const [isFolded, setIsFolded] = useState(!overPhoto)
  useAnimatedReaction(
    () => fold.value > 0.5,
    (folded, before) => {
      if (folded !== before) runOnJS(setIsFolded)(folded)
    },
  )
  return focused ? <StatusBar barStyle={isFolded ? 'dark-content' : 'light-content'} /> : null
}
