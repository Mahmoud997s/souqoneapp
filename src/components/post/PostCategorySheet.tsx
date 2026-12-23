import React, { useMemo } from 'react'
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { FilterGlassTokens } from '../../constants/filterGlassTokens'
import type { PostCategoryId, PostCategoryOption } from '../../constants/postCategories'
import { PostCategoryCard } from './PostCategoryCard'
import { PostCategoryTokens as T } from './postCategoryTokens'

/** A finger that moves less than this is a press, not a drag. */
const DRAG_START = 8

interface PostCategorySheetProps {
  categories: readonly PostCategoryOption[]
  topInset: number
  bottomInset: number
  onSelectCategory: (categoryId: PostCategoryId) => void
  onCancel: () => void
}

function useDragDownToClose(onClose: () => void) {
  return useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, { dy }) => dy > DRAG_START,
        onPanResponderRelease: (_event, { dy }) => {
          if (dy > T.dragDismissThreshold) onClose()
        },
      }).panHandlers,
    [onClose],
  )
}

/** Asks which section the new listing is for. */
export function PostCategorySheet({ categories, topInset, bottomInset, onSelectCategory, onCancel }: PostCategorySheetProps) {
  const screen = useWindowDimensions()
  const drag = useDragDownToClose(onCancel)
  const cardWidth = Math.floor((screen.width - 2 * T.side - (T.columns - 1) * T.gap) / T.columns)
  return (
    <View style={s.screen} onAccessibilityEscape={onCancel}>
      <Pressable
        testID="post-category-backdrop"
        style={s.backdrop}
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel="إغلاق"
      />
      <View testID="post-category-sheet" style={[s.sheet, { maxHeight: screen.height - topInset }]}>
        <View testID="post-category-drag" {...drag}>
          <View style={s.handle} />
          <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
            ماذا تبيع؟
          </Text>
        </View>
        <ScrollView
          testID="post-category-list"
          style={s.list}
          contentContainerStyle={[s.grid, { paddingBottom: bottomInset + T.bottom }]}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {categories.map((category) => (
            <PostCategoryCard
              key={category.id}
              category={category}
              width={cardWidth}
              onPress={() => onSelectCategory(category.id)}
            />
          ))}
        </ScrollView>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: FilterGlassTokens.sheet.bottomSheetOverlayBg },
  sheet: {
    borderTopLeftRadius: T.sheetTopRadius,
    borderTopRightRadius: T.sheetTopRadius,
    backgroundColor: Colors.surface,
  },
  handle: {
    alignSelf: 'center',
    width: T.handle.width,
    height: T.handle.height,
    borderRadius: T.handle.height / 2,
    marginTop: T.handle.top,
    marginBottom: T.handle.after,
    backgroundColor: Colors.border,
  },
  title: {
    marginHorizontal: T.side,
    marginBottom: T.titleAfter,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: T.title,
    lineHeight: T.titleLine,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  // Short of room (a small phone, or large text) the cards scroll and the title stays.
  list: { flexGrow: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: T.gap, paddingHorizontal: T.side },
})
