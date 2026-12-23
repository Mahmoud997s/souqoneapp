import React, { memo } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME } from '../../homeTokens'
import type { HomeRow } from '../../utils/buildHomeRows'
import type { HomeBrand } from '../../utils/homeBrands'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { HomeBlock } from './HomeBlock'

const { box, radius, gap, labelGap, label, labelLine, titleAfter, after } = HOME.brands
const CARS = '/cars/browse'

const openCars = () => router.push(CARS)
const openBrand = ({ brand }: HomeBrand) =>
  router.push({ pathname: CARS, params: { brandId: brand.id, make: brand.name } })

/** "ماركات السيارات": the cars page, open on one brand. */
export const BrandsBlock = memo(function BrandsBlock({ row }: { row: Extract<HomeRow, { type: 'brands' }> }) {
  return (
    <HomeBlock
      testID="home-row-brands"
      after={after}
      titleAfter={titleAfter}
      title={HOME_FEED_TEXTS.modules.brands}
      onSeeAll={openCars}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
        {row.brands.map((homeBrand) => (
          <Brand key={homeBrand.brand.id} homeBrand={homeBrand} />
        ))}
      </ScrollView>
    </HomeBlock>
  )
})

function Brand({ homeBrand }: { homeBrand: HomeBrand }) {
  const { brand, logo } = homeBrand
  const name = brand.nameAr ?? brand.name
  return (
    <Pressable
      testID={`home-brand-${brand.slug}`}
      style={({ pressed }) => [s.brand, pressed && s.pressed]}
      onPress={() => openBrand(homeBrand)}
      accessibilityRole="button"
      accessibilityLabel={name}
    >
      <View style={s.box}>
        <Image source={logo.image} style={{ width: logo.width, height: logo.height }} contentFit="contain" accessible={false} />
      </View>
      <Text style={s.label} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {name}
      </Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap, paddingHorizontal: HOME.side },
  brand: { width: box, alignItems: 'center', gap: labelGap },
  pressed: { transform: [{ scale: 0.95 }] },
  box: {
    width: box,
    height: box,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // A long name may pass its box's edges, as in the drawing: the gap has the room.
  label: {
    marginHorizontal: -gap / 2 + 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: label,
    lineHeight: labelLine,
    color: Colors.cardTitle,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
})
