import React, { memo } from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { router } from 'expo-router'
import { operatorSlideWidth } from '../../../../components/cards/operatorCardLayout'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import type { HomeFeedListing } from '../../api/homeFeedTypes'
import { HOME } from '../../homeTokens'
import type { HomeRow } from '../../utils/buildHomeRows'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { HomeCard } from '../HomeCard'
import { HomeBlock } from './HomeBlock'
import { ModuleRow } from './ModuleRow'

const { gap, after, shadow } = HOME.operators

const operatorCard = (listing: HomeFeedListing) => <OperatorSlide listing={listing} />

function OperatorSlide({ listing }: { listing: HomeFeedListing }) {
  const { width } = useWindowDimensions()
  return (
    <View testID="home-operator-slide" style={{ width: operatorSlideWidth(width) }}>
      <HomeCard listing={listing} size="large" via="home_strip" />
    </View>
  )
}

const openOperators = () => router.push('/equipment/operators/browse')

/** "مشغلين معدات": the best operators available for work, and how many of them are connected now. */
export const OperatorsBlock = memo(function OperatorsBlock({ row }: { row: Extract<HomeRow, { type: 'operators' }> }) {
  const { width } = useWindowDimensions()
  return (
    <HomeBlock
      testID="home-row-operators"
      after={after}
      title={HOME_FEED_TEXTS.modules.operators}
      note={row.online > 0 ? <OnlineNote count={row.online} /> : null}
      onSeeAll={openOperators}
    >
      <ModuleRow
        rowKey={row.key}
        listings={row.items}
        renderCard={operatorCard}
        gap={gap}
        shadowRoom={shadow}
        snapStep={operatorSlideWidth(width) + gap}
      />
    </HomeBlock>
  )
})

function OnlineNote({ count }: { count: number }) {
  return (
    <View style={s.online} testID="home-operators-online">
      <View style={s.dot} />
      <Text style={s.onlineText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {HOME_FEED_TEXTS.operatorsOnline(count)}
      </Text>
    </View>
  )
}

const s = StyleSheet.create({
  online: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginStart: 2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: CardSystem.radius.badge,
    backgroundColor: Colors.cardMintSurface,
  },
  dot: {
    width: HOME.operators.onlineDot,
    height: HOME.operators.onlineDot,
    borderRadius: HOME.operators.onlineDot / 2,
    backgroundColor: Colors.primaryStrong,
  },
  onlineText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: HOME.operators.online,
    lineHeight: HOME.operators.onlineLine,
    color: Colors.primaryStrong,
    writingDirection: 'rtl',
  },
})
