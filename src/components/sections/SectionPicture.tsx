import React from 'react'
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { Image } from 'expo-image'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import type { HomeCategory } from '../../constants/homeCategories'

interface SectionPictureProps {
  category: HomeCategory
  /** The picture's height and corner. */
  pictureStyle: StyleProp<ViewStyle>
  /** The name's size, and its room under the picture. */
  labelStyle: StyleProp<TextStyle>
  /** Drawn over the picture. */
  children?: React.ReactNode
}

/** A section as its picture with its name under it: on the home and in the introduction. */
export function SectionPicture({ category, pictureStyle, labelStyle, children }: SectionPictureProps) {
  return (
    <>
      <View style={[s.picture, pictureStyle]}>
        <Image source={category.image} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        {children}
      </View>
      <Text style={[s.label, labelStyle]} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {category.label}
      </Text>
    </>
  )
}

const s = StyleSheet.create({
  picture: { overflow: 'hidden', backgroundColor: Colors.homeTile },
  label: {
    paddingHorizontal: 4,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
