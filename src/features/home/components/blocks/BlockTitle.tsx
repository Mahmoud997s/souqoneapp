import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME } from '../../homeTokens'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'

/** The words are 20 high; the finger gets 44. */
const HIT_SLOP = 12

export interface BlockTitleProps {
  title: string
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name']
  /** A short note beside the title, e.g. how many operators are online. */
  note?: React.ReactNode
  onSeeAll?: () => void
}

/** The title of a part of the home, with "عرض الكل" where it has a page of its own. */
export function BlockTitle({ title, icon, note, onSeeAll }: BlockTitleProps) {
  return (
    <View style={s.row}>
      <View style={s.start}>
        {icon && <MaterialCommunityIcons name={icon} size={HOME.block.titleIcon} color={Colors.primaryStrong} />}
        <Text style={s.title} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale} accessibilityRole="header">
          {title}
        </Text>
        {note}
      </View>
      {onSeeAll && (
        <Pressable
          testID="home-see-all"
          style={s.seeAll}
          onPress={onSeeAll}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={`${HOME_FEED_TEXTS.seeAll}: ${title}`}
        >
          <Text style={s.seeAllText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {HOME_FEED_TEXTS.seeAll}
          </Text>
          <Ionicons name="chevron-back" size={HOME.block.seeAllIcon} color={Colors.primaryStrong} />
        </Pressable>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: HOME.side,
  },
  start: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: {
    flexShrink: 1,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: HOME.block.title,
    lineHeight: HOME.block.titleLine,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: HOME.block.seeAll,
    lineHeight: HOME.block.seeAllLine,
    color: Colors.primaryStrong,
    writingDirection: 'rtl',
  },
})
