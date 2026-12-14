import React, { useCallback } from 'react'
import { Pressable, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import { CategoryCardTokens } from '../../../../constants/topBarTokens'
import { HOME_CATEGORIES, HOME_GRID_TILES, type HomeCategoryItem, type HomeGridTile } from '../../../../constants/homeCategories'
import { TopBarGlassSurface } from '../../../../components/ui/TopBarGlassSurface'
import { BAR_WAVES, BrandFill, ICON_WAVES } from '../../../../components/ui/BrandFill'
import { GlassFace } from '../../../../components/navigation/GlassFace'
import type { GlassSupport } from '../../../../components/navigation/glassSupport'
import { FEED_SIDE_PADDING } from '../rows/HomeFeedRows'
import { cardOpacity, foldProgress, tileFold } from '../../utils/homeHeaderMotion'
import { useWorkletFlag } from '../../../../components/navigation/BrandHeader'

// Prototype `.hc-card` geometry (approved Dec 14).
const COLUMNS = 3
const COL_GAP = 6
const ROW_GAP = 9
const CARD_PAD_H = 6
const CARD_BORDER = 1
const TILE_H = 52
const TILE_R = 9
const ICON = 28
const ICON_R = 7
const GLYPH = 18
const CHEV = 15
const WIDE_H = 44
const WIDE_R = 17
const WIDE_INSET = 3.5
const WIDE_CHEV = 18
const FONT_SCALE = 1.3

const byId = new Map(HOME_CATEGORIES.map((c) => [c.id, c]))

/** The tile width and the browse bar width for a screen width. */
export function categoryCardSizes(screenWidth: number) {
  const inner = screenWidth - FEED_SIDE_PADDING * 2 - (CARD_PAD_H + CARD_BORDER) * 2
  return { tile: (inner - COL_GAP * (COLUMNS - 1)) / COLUMNS, wide: inner - WIDE_INSET * 2 }
}

export interface SmartHomeCategoryCardProps {
  motionY: SharedValue<number>
  gridHeight: SharedValue<number>
  glassSupport: GlassSupport
  onPress: (category: HomeCategoryItem) => void
}

/**
 * The page's categories card: a title, a line under it, six glass tiles (brand
 * icon square, name, two-line subtitle, chevron) and the browse bar in the brand
 * fill. Once the header has closed, its pieces fold away one after another while
 * the same entries drop into the header tabs. Each tile opens its section's page.
 */
export function SmartHomeCategoryCard({ motionY, gridHeight, glassSupport, onPress }: SmartHomeCategoryCardProps) {
  const { width } = useWindowDimensions()
  const sizes = categoryCardSizes(width)
  const fold = useDerivedValue(() => foldProgress(motionY.value, gridHeight.value))
  const cardStyle = useAnimatedStyle(() => ({ opacity: cardOpacity(fold.value) }))
  const press = useCallback(
    (id: string) => {
      const c = byId.get(id)
      if (c) onPress(c)
    },
    [onPress],
  )

  return (
    <Animated.View
      style={[s.card, cardStyle]}
      onLayout={(e) => {
        gridHeight.value = e.nativeEvent.layout.height
      }}
      testID="smart-home-category-card"
    >
      <View style={s.material} pointerEvents="none">
        <TopBarGlassSurface
          testID="smart-home-category-card-material"
          kind="background"
          borderRadius={CategoryCardTokens.radius}
          support={glassSupport}
        />
      </View>
      <Folding index={0} fold={fold} style={s.head}>
        <Text style={s.title} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
          اكتشف ما تبحث عنه
        </Text>
      </Folding>
      <Folding index={1} fold={fold}>
        <Text style={s.sub} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
          كل احتياجاتك في عالم السيارات والمعدات والخدمات في مكان واحد.
        </Text>
      </Folding>
      <View style={s.grid}>
        {HOME_GRID_TILES.map((t, i) => (
          <Folding key={t.id} index={i + 2} fold={fold} style={t.wide ? s.wideSlot : undefined}>
            {t.wide ? (
              <WideBar tile={t} width={sizes.wide} onPress={press} />
            ) : (
              <Tile tile={t} width={sizes.tile} support={glassSupport} onPress={press} />
            )}
          </Folding>
        ))}
      </View>
    </Animated.View>
  )
}

/** Folds one piece away as the header tabs come in; a piece takes taps only while mostly shown. */
function Folding({
  index,
  fold,
  style,
  children,
}: {
  index: number
  fold: SharedValue<number>
  style?: StyleProp<ViewStyle>
  children: React.ReactNode
}) {
  const anim = useAnimatedStyle(() => {
    const k = tileFold(fold.value, index)
    return { opacity: 1 - k, transform: [{ translateY: -18 * k }, { scale: 1 - 0.32 * k }] }
  })
  const live = useWorkletFlag(() => {
    'worklet'
    return tileFold(fold.value, index) <= 0.5
  }, true)
  return (
    <Animated.View style={[style, anim]} pointerEvents={live ? 'box-none' : 'none'}>
      {children}
    </Animated.View>
  )
}

const Tile = React.memo(function Tile({
  tile,
  width,
  support,
  onPress,
}: {
  tile: HomeGridTile
  width: number
  support: GlassSupport
  onPress: (id: string) => void
}) {
  const label = byId.get(tile.id)?.label ?? ''
  return (
    <Pressable
      onPress={() => onPress(tile.id)}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={`category-tile-${tile.id}`}
      style={({ pressed }) => [s.tile, { width }, pressed && s.tilePressed]}
    >
      <GlassFace support={support} preset="onLight" radius={TILE_R} testID={`category-tile-${tile.id}-face`} />
      <BrandFill
        width={ICON}
        height={ICON}
        radius={ICON_R}
        waves={ICON_WAVES}
        edge="glass"
        style={s.icon}
        testID={`category-tile-${tile.id}-icon`}
      >
        <View style={s.centre} pointerEvents="none">
          <MaterialCommunityIcons name={tile.glyph} size={GLYPH} color={Colors.white} style={s.glyph} />
        </View>
      </BrandFill>
      <View style={s.text} pointerEvents="none">
        <Text style={s.label} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
          {label}
        </Text>
        <Text style={s.tileSub} numberOfLines={2} maxFontSizeMultiplier={FONT_SCALE}>
          {tile.sub}
        </Text>
      </View>
      <View style={s.chev} pointerEvents="none">
        <GlassFace support={support} preset="onLight" glass={false} radius={CHEV / 2} testID={`category-tile-${tile.id}-chevron`} />
        <MaterialCommunityIcons name="chevron-left" size={10} color={Colors.primary} />
      </View>
    </Pressable>
  )
})

const WideBar = React.memo(function WideBar({
  tile,
  width,
  onPress,
}: {
  tile: HomeGridTile
  width: number
  onPress: (id: string) => void
}) {
  const label = tile.wide?.label ?? ''
  return (
    <Pressable
      onPress={() => onPress(tile.id)}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={`category-tile-${tile.id}`}
      style={({ pressed }) => pressed && s.widePressed}
    >
      <BrandFill width={width} height={WIDE_H} radius={WIDE_R} waves={BAR_WAVES} edge="rim" testID={`category-tile-${tile.id}-fill`}>
        <View style={s.wideIn} pointerEvents="none">
          <MaterialCommunityIcons name={tile.glyph} size={GLYPH} color={Colors.white} />
          <View style={s.wideDivider} />
          <View>
            <Text style={s.wideLabel} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
              {label}
            </Text>
            <Text style={s.wideSub} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
              {tile.sub}
            </Text>
          </View>
        </View>
        <View style={s.wideChev} pointerEvents="none">
          <MaterialCommunityIcons name="chevron-left" size={12} color={CategoryCardTokens.wideChevronColor} />
        </View>
      </BrandFill>
    </Pressable>
  )
})

const rtl = { textAlign: 'left', writingDirection: 'rtl' } as const

const s = StyleSheet.create({
  card: {
    marginTop: 2,
    marginBottom: 14,
    marginHorizontal: FEED_SIDE_PADDING,
    paddingTop: 10,
    paddingBottom: 11,
    paddingHorizontal: CARD_PAD_H,
    borderRadius: CategoryCardTokens.radius,
    borderWidth: CARD_BORDER,
    borderColor: CategoryCardTokens.borderColor,
    boxShadow: CategoryCardTokens.shadow,
  },
  material: { ...StyleSheet.absoluteFill, borderRadius: CategoryCardTokens.radius, overflow: 'hidden' },
  head: { height: 17, paddingHorizontal: 2 },
  title: { ...rtl, fontFamily: 'Almarai_800ExtraBold', fontSize: 14, lineHeight: 15, color: Colors.text },
  sub: {
    ...rtl,
    marginTop: 1,
    height: 9,
    paddingHorizontal: 2,
    fontFamily: 'Almarai_400Regular',
    fontSize: 7.5,
    lineHeight: 9,
    color: Colors.textMuted,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: COL_GAP, rowGap: ROW_GAP, marginTop: 10 },
  tile: { height: TILE_H, borderRadius: TILE_R, overflow: 'hidden', justifyContent: 'center' },
  tilePressed: { transform: [{ scale: 0.96 }] },
  icon: { position: 'absolute', start: 7, top: (TILE_H - ICON) / 2 },
  centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  glyph: {
    textShadowColor: CategoryCardTokens.glyphShadowColor,
    textShadowOffset: { width: 0, height: 0.5 },
    textShadowRadius: 1,
  },
  text: { position: 'absolute', start: 42, end: 23 },
  label: { ...rtl, fontFamily: 'Almarai_800ExtraBold', fontSize: 9, lineHeight: 11, color: Colors.text },
  tileSub: { ...rtl, marginTop: 3, fontFamily: 'Almarai_400Regular', fontSize: 6.5, lineHeight: 8, color: Colors.textMuted },
  chev: {
    position: 'absolute',
    end: 5,
    top: (TILE_H - CHEV) / 2,
    width: CHEV,
    height: CHEV,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wideSlot: { width: '100%', marginTop: 3, paddingHorizontal: WIDE_INSET },
  widePressed: { transform: [{ scale: 0.98 }] },
  wideIn: { ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11 },
  wideDivider: { width: 1.5, height: 23, borderRadius: 1, backgroundColor: CategoryCardTokens.wideDividerColor },
  wideLabel: { ...rtl, fontFamily: 'Almarai_800ExtraBold', fontSize: 9, lineHeight: 11, color: Colors.white },
  wideSub: {
    ...rtl,
    marginTop: 2,
    fontFamily: 'Almarai_400Regular',
    fontSize: 6.5,
    lineHeight: 8,
    color: CategoryCardTokens.wideSubColor,
  },
  wideChev: {
    position: 'absolute',
    end: 14,
    top: (WIDE_H - WIDE_CHEV) / 2,
    width: WIDE_CHEV,
    height: WIDE_CHEV,
    borderRadius: WIDE_CHEV / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CategoryCardTokens.wideChevronBg,
    boxShadow: CategoryCardTokens.wideChevronShadow,
  },
})
