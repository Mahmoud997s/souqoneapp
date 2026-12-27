import React from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { MoreAdsError, MoreAdsLoading } from '../../../../components/states/MoreAds'
import { SlowNotice } from '../../../../components/states/SlowNotice'
import { StateBlock } from '../../../../components/states/StateBlock'
import { StateButton } from '../../../../components/states/StateButton'
import { StatePanel } from '../../../../components/states/StatePanel'
import { whiteBarSpace } from '../../../../constants/whiteBar'
import { useSlowLoad } from '../../../../hooks/useSlowLoad'
import { openSupportMail } from '../../../../utils/openSupportMail'
import type { HomeFeedSection } from '../../api/homeFeedTypes'
import { HOME } from '../../homeTokens'
import type { useHomeFeed } from '../../hooks/useHomeFeed'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { FeedSkeleton } from './FeedSkeleton'
import { HomeEmptyState } from './HomeEmptyState'
import { HomeErrorState } from './HomeErrorState'
import { HomeSkeleton } from './HomeSkeleton'

interface HomeFeedEndProps {
  feed: ReturnType<typeof useHomeFeed>
  section: HomeFeedSection
  /** Only the header stands over it, so a state takes the whole page. */
  isBare: boolean
  isLoggedIn: boolean
  onAddListing: () => void
  onSignIn: () => void
  onBackToTop: () => void
}

/** What stands after the last ad, or in the place of all of them. */
export function HomeFeedEnd(props: HomeFeedEndProps) {
  const { feed, section, isBare, onAddListing } = props
  const isSlow = useSlowLoad(feed.isInitialLoading)
  if (feed.isInitialLoading) {
    return (
      <>
        {isSlow && <SlowNotice testID="home-feed-slow" notice={HOME_FEED_TEXTS.slow} />}
        {isBare ? <HomeSkeleton /> : <FeedSkeleton section={section} />}
      </>
    )
  }
  if (feed.isInitialError) {
    const error = <HomeErrorState kind={feed.errorKind ?? 'server'} onRetry={feed.retry} />
    return isBare ? <WholePage>{error}</WholePage> : <StatePanel style={s.tall}>{error}</StatePanel>
  }
  if (feed.isEmpty) {
    return (
      <StatePanel style={s.tall}>
        <HomeEmptyState section={section} onAddListing={onAddListing} />
      </StatePanel>
    )
  }
  return <AfterLastAd {...props} />
}

/** The room between the header and the bottom bar, with a state in its middle. */
function WholePage({ children }: { children: React.ReactNode }) {
  const { height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const headerHeight = HOME.header.top + HOME.header.button + HOME.header.bottom
  return (
    <View style={[s.wholePage, { minHeight: height - insets.top - headerHeight - whiteBarSpace(insets.bottom) }]}>
      {children}
    </View>
  )
}

function AfterLastAd({ feed, isLoggedIn, onSignIn, onBackToTop }: HomeFeedEndProps) {
  if (feed.isFetchingMore) return <MoreAdsLoading testID="home-feed-loading-more" label={HOME_FEED_TEXTS.loadingMore} />
  if (feed.isMoreError && feed.errorKind === 'rate_limited' && !isLoggedIn) {
    return (
      <StatePanel>
        <StateBlock testID="home-feed-guest-limit" art="guest" {...HOME_FEED_TEXTS.guestLimit}>
          <StateButton testID="home-sign-in" label={HOME_FEED_TEXTS.signIn} icon="log-in-outline" onPress={onSignIn} />
        </StateBlock>
      </StatePanel>
    )
  }
  if (feed.isMoreError) {
    return (
      <MoreAdsError
        testID="home-feed-more-error"
        notice={HOME_FEED_TEXTS.moreError}
        retryLabel={HOME_FEED_TEXTS.retry}
        onRetry={feed.retryMore}
      />
    )
  }
  if (!feed.isEnd) return null
  return (
    <StatePanel>
      <StateBlock testID="home-feed-end" art="end" {...HOME_FEED_TEXTS.end}>
        <StateButton testID="home-feed-back-to-top" label={HOME_FEED_TEXTS.backToTop} icon="arrow-up" onPress={onBackToTop} />
        <StateButton testID="home-support" look="soft" label={HOME_FEED_TEXTS.support} icon="headset-outline" onPress={openSupportMail} />
      </StateBlock>
    </StatePanel>
  )
}

const s = StyleSheet.create({
  tall: { minHeight: HOME.state.emptyHeight },
  wholePage: { justifyContent: 'center', paddingBottom: 24 },
})
