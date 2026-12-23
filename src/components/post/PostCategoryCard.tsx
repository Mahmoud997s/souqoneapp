import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import type { PostCategoryOption } from '../../constants/postCategories'
import { PostCategoryTokens as T } from './postCategoryTokens'

interface PostCategoryCardProps {
  category: PostCategoryOption
  width: number
  onPress: () => void
}

/** A section to add to: its picture from the home, and its name on a grey strip. */
export function PostCategoryCard({ category: { id, label, image }, width, onPress }: PostCategoryCardProps) {
  return (
    <Pressable
      testID={`post-category-card-${id}`}
      style={({ pressed }) => [s.card, { width }, pressed && s.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={s.photo}>
        {/* The car's picture is far wider than a card: filling the card with it would cut the car off. */}
        <Image
          testID={`post-category-photo-${id}`}
          source={image}
          style={StyleSheet.absoluteFill}
          contentFit={id === 'cars' ? 'contain' : 'cover'}
          accessible={false}
        />
      </View>
      <Text style={s.label} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {label}
      </Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  card: { overflow: 'hidden', borderRadius: T.cardRadius, backgroundColor: Colors.gray100Surface },
  pressed: { transform: [{ scale: 0.98 }] },
  // The pictures' own backdrop, so the room around the car does not show an edge.
  photo: { width: '100%', aspectRatio: T.photoRatio, backgroundColor: Colors.homeTile },
  label: {
    paddingVertical: T.labelPadding,
    paddingHorizontal: 4,
    fontFamily: 'Almarai_700Bold',
    fontSize: T.label,
    lineHeight: T.labelLine,
    color: Colors.cardTitle,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
})
