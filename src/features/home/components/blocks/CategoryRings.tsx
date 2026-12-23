import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME_CATEGORIES, type HomeCategory } from '../../../../constants/homeCategories'
import { gradientPoints } from '../../../../utils/gradientPoints'
import { HOME } from '../../homeTokens'

const EDGE_COLORS = [Colors.homeSky, Colors.primary, Colors.primaryStrong] as const
const EDGE = gradientPoints(215, HOME.rings.size, HOME.rings.size)

interface CategoryRingsProps {
  onOpen: (category: HomeCategory) => void
}

/** The sections as round icons in one row that swipes. */
export const CategoryRings = React.memo(function CategoryRings({ onOpen }: CategoryRingsProps) {
  return (
    <View style={s.block} testID="home-rings">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
        {HOME_CATEGORIES.map((category) => (
          <Pressable
            key={category.id}
            testID={`home-ring-${category.id}`}
            style={({ pressed }) => [s.item, pressed && s.pressed]}
            onPress={() => onOpen(category)}
            accessibilityRole="button"
            accessibilityLabel={category.label}
          >
            <LinearGradient colors={EDGE_COLORS} start={EDGE.start} end={EDGE.end} style={s.ring}>
              <View style={s.inside}>
                <MaterialCommunityIcons name={category.icon} size={HOME.rings.icon} color={Colors.primaryStrong} />
              </View>
            </LinearGradient>
            <Text style={s.label} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {category.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
})

const s = StyleSheet.create({
  block: {
    paddingTop: HOME.rings.top,
    paddingBottom: HOME.rings.bottom,
    marginBottom: HOME.rings.after,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardDivider,
  },
  row: { flexDirection: 'row', gap: HOME.rings.gap, paddingHorizontal: HOME.side },
  item: { width: HOME.rings.size, alignItems: 'center', gap: HOME.rings.labelGap },
  pressed: { transform: [{ scale: 0.95 }] },
  ring: {
    width: HOME.rings.size,
    height: HOME.rings.size,
    borderRadius: HOME.rings.size / 2,
    padding: HOME.rings.edge,
  },
  inside: {
    flex: 1,
    borderRadius: HOME.rings.size / 2,
    borderWidth: HOME.rings.white,
    borderColor: Colors.white,
    backgroundColor: Colors.cardMintSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: 'Almarai_700Bold',
    fontSize: HOME.rings.label,
    lineHeight: HOME.rings.labelLine,
    color: Colors.cardTitle,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
})
