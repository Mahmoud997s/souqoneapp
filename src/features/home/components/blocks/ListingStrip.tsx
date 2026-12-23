import React, { memo } from 'react'
import type { HomeFeedListing } from '../../api/homeFeedTypes'
import { HOME } from '../../homeTokens'
import type { HomeRow } from '../../utils/buildHomeRows'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { HomeCard } from '../HomeCard'
import { HomeBlock } from './HomeBlock'
import { ModuleRow } from './ModuleRow'

const quickPickCard = (listing: HomeFeedListing) => <HomeCard listing={listing} size="featured" isQuickPick via="home_strip" />
const nearbyCard = (listing: HomeFeedListing) => <HomeCard listing={listing} size="featured" via="home_strip" />

const { quickPicks, nearby } = HOME

const LOOKS = {
  quickPicks: {
    title: { title: HOME_FEED_TEXTS.modules.quickPicks, icon: 'lightning-bolt' },
    after: quickPicks.after,
    row: { renderCard: quickPickCard, gap: quickPicks.gap, shadowRoom: quickPicks.glow },
  },
  nearbyServices: {
    title: { title: HOME_FEED_TEXTS.modules.nearbyServices },
    after: nearby.after,
    row: { renderCard: nearbyCard, gap: nearby.gap },
  },
} as const

/** "اختيارات سريعة" or "قريب منك". */
export const ListingStrip = memo(function ListingStrip({ row }: { row: Extract<HomeRow, { type: 'strip' }> }) {
  const look = LOOKS[row.strip]
  return (
    <HomeBlock testID={`home-row-${row.key}`} after={look.after} {...look.title}>
      <ModuleRow rowKey={row.key} listings={row.items} {...look.row} />
    </HomeBlock>
  )
})
