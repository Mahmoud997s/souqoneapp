import React from 'react'
import { openSupportMail } from '../../../../utils/openSupportMail'
import type { HomeFeedErrorKind } from '../../api/homeFeed'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import type { StateArtKind } from '../../../../components/states/StateArt'
import { StateBlock } from '../../../../components/states/StateBlock'
import { StateButton } from '../../../../components/states/StateButton'

const ARTS: Record<HomeFeedErrorKind, StateArtKind> = { network: 'offline', server: 'server', rate_limited: 'busy' }

interface HomeErrorStateProps {
  kind: HomeFeedErrorKind
  onRetry: () => void
}

/** The ads did not come and there are none to show. */
export function HomeErrorState({ kind, onRetry }: HomeErrorStateProps) {
  return (
    <StateBlock testID={`home-feed-error-${kind}`} art={ARTS[kind]} {...HOME_FEED_TEXTS.error[kind]} isAlert>
      <StateButton testID="home-retry" label={HOME_FEED_TEXTS.retry} icon="refresh" onPress={onRetry} />
      {kind === 'server' && (
        <StateButton testID="home-support" look="soft" label={HOME_FEED_TEXTS.support} icon="headset-outline" onPress={openSupportMail} />
      )}
    </StateBlock>
  )
}
