import React from 'react'
import { Image } from 'expo-image'
import { AUTH_COPY } from '../../constants/authMessages'

const NAME = require('../../../assets/images/home/app-name.png')

/** The name at the size the start of the app draws it. The home's header passes its own. */
const SIZE = { width: 107, height: 30 } as const

/** The app's name as its brand draws it. */
export function AppName({ width = SIZE.width, height = SIZE.height }: { width?: number; height?: number }) {
  return (
    <Image
      source={NAME}
      style={{ width, height }}
      contentFit="contain"
      accessible
      accessibilityRole="header"
      accessibilityLabel={AUTH_COPY.common.brandName}
    />
  )
}
