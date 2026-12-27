import React, { memo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import Animated, { useAnimatedStyle, withTiming, type SharedValue } from 'react-native-reanimated'
import { PhotoGlow } from '../../../../components/ui/motion/PhotoGlow'
import { usePressShrink } from '../../../../components/ui/motion/usePressShrink'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Fonts, Typography } from '../../../../constants/typography'
import { BROWSE } from '../../browseTokens'
import type { Option } from '../../model/section'
import { CarFloor } from './CarFloor'

const { visual: VISUAL } = BROWSE
const { logo: LOGO, name: NAME, photo: PHOTO } = VISUAL
/** The chosen picture stands out by this much. */
const CHOSEN = { scale: 1.1, ms: { duration: 220 } }
/** The page's own colour: over the page it changes nothing, so the light shows on the picture alone. */
const LIGHT = [Colors.pageClear, Colors.pageLight] as const

export interface PictureTileProps {
  option: Option
  isOn: boolean
  /** How far the light over the pictures has gone. */
  glow: SharedValue<number>
  onPress: (value: string) => void
}

/** The brand's logo, or its first letters when the app has none. */
function LogoMark({ option: { label, picture, icon } }: Pick<PictureTileProps, 'option'>) {
  if (picture) {
    return <Image source={picture.image} style={{ width: picture.width, height: picture.height }} contentFit="contain" accessible={false} />
  }
  if (icon) return <MaterialCommunityIcons name={icon} size={LOGO.icon} color={Colors.primaryStrong} />
  return (
    <Text style={s.letters} maxFontSizeMultiplier={CardSystem.maxFontScale}>
      {label.slice(0, 2)}
    </Text>
  )
}

/** A white box with a name under it. */
function BoxTile({ option, isOn, onPress, children }: React.PropsWithChildren<Omit<PictureTileProps, 'glow'>>) {
  const { value, label, short = label } = option
  return (
    <Pressable
      testID={`browse-tile-${value}`}
      style={({ pressed }) => [s.logoTile, pressed && s.pressed]}
      onPress={() => onPress(value)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isOn }}
    >
      <View style={[s.box, isOn && s.boxOn]}>{children}</View>
      <Text style={[s.label, isOn && s.labelOn]} numberOfLines={2} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {short}
      </Text>
    </Pressable>
  )
}

/** A brand in a white box. */
export const LogoTile = memo(function LogoTile({ glow, ...tile }: PictureTileProps) {
  return (
    <BoxTile {...tile}>
      <LogoMark option={tile.option} />
      <PhotoGlow testID="browse-tile-glow" progress={glow} width={LOGO.box} height={LOGO.box} />
    </BoxTile>
  )
})

/** A kind of thing in a white box, by its icon. */
export const IconTile = memo(function IconTile({ glow: _glow, ...tile }: PictureTileProps) {
  return (
    <BoxTile {...tile}>
      <MaterialCommunityIcons name={tile.option.icon} size={LOGO.ownIcon} color={Colors.primaryStrong} />
    </BoxTile>
  )
})

/** A name with no picture. */
export const NameTile = memo(function NameTile({ option: { value, label }, isOn, onPress }: PictureTileProps) {
  return (
    <Pressable
      testID={`browse-tile-${value}`}
      style={[s.nameTile, isOn && s.nameTileOn]}
      onPress={() => onPress(value)}
      hitSlop={{ top: 2, bottom: 2 }}
      accessibilityRole="button"
      accessibilityState={{ selected: isOn }}
      accessibilityLabel={label}
    >
      <Text style={[s.name, isOn && s.labelOn]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {label}
      </Text>
    </Pressable>
  )
})

/** A picture that stands on the page, on its own shadow. */
export const PhotoTile = memo(function PhotoTile({ option, isOn, glow, onPress }: PictureTileProps) {
  const { value, label, picture } = option
  const { style: shrinking, handlers } = usePressShrink(0.95)
  const growing = useAnimatedStyle(() => ({ transform: [{ scale: withTiming(isOn ? CHOSEN.scale : 1, CHOSEN.ms) }] }))
  return (
    <Pressable
      testID={`browse-tile-${value}`}
      style={s.photoTile}
      onPress={() => onPress(value)}
      {...handlers}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isOn }}
    >
      <CarFloor isOn={isOn} />
      <Animated.View style={[s.photo, shrinking]}>
        <Animated.View style={[s.photoInside, growing]}>
          {picture && <Image source={picture.image} style={StyleSheet.absoluteFill} contentFit="contain" contentPosition="bottom" accessible={false} />}
          <PhotoGlow testID="browse-tile-glow" progress={glow} {...PHOTO.image} colors={LIGHT} />
        </Animated.View>
      </Animated.View>
      <Text style={[s.label, s.photoLabel, isOn && s.labelOn]} numberOfLines={2} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {label}
      </Text>
    </Pressable>
  )
})

const s = StyleSheet.create({
  nameTile: {
    height: NAME.height,
    justifyContent: 'center',
    paddingHorizontal: NAME.side,
    borderRadius: NAME.radius,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  nameTileOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.cardMintSurface },
  name: { ...NAME.text, color: Colors.cardBody, writingDirection: 'rtl' },
  pressed: { transform: [{ scale: 0.95 }] },
  label: { ...VISUAL.label, color: Colors.cardTitle, textAlign: 'center', writingDirection: 'rtl' },
  labelOn: { fontFamily: Fonts.heavy, color: Colors.primaryStrong },
  logoTile: { width: LOGO.width, alignItems: 'center', gap: LOGO.labelGap },
  box: {
    width: LOGO.box,
    height: LOGO.box,
    borderRadius: LOGO.radius,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  boxOn: { borderWidth: 2, borderColor: Colors.primaryStrong, backgroundColor: Colors.cardMintSurface },
  letters: { ...Typography.label.heavy, color: Colors.primaryStrong },
  photoTile: { width: PHOTO.width, minHeight: PHOTO.height },
  photo: { position: 'absolute', top: PHOTO.top, start: (PHOTO.width - PHOTO.image.width) / 2, ...PHOTO.image },
  photoInside: { ...PHOTO.image, overflow: 'hidden', transformOrigin: '50% 100%' },
  photoLabel: { marginTop: PHOTO.labelTop },
})
