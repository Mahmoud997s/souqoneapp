import React from 'react'
import { HOME_CATEGORIES } from '../../../../constants/homeCategories'
import type { HomeFeedSection } from '../../api/homeFeedTypes'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { StateBlock } from '../../../../components/states/StateBlock'
import { StateButton } from '../../../../components/states/StateButton'

/** No ads at all, or none in the chosen section. */
export function HomeEmptyState({ section, onAddListing }: { section: HomeFeedSection; onAddListing: () => void }) {
  const category = HOME_CATEGORIES.find(({ id }) => id === section)
  return (
    <StateBlock
      testID={`home-feed-empty-${section}`}
      art="empty"
      icon={category?.icon ?? 'view-grid'}
      title={HOME_FEED_TEXTS.empty.title(category?.label)}
      text={HOME_FEED_TEXTS.empty.text}
    >
      <StateButton testID="home-add-listing" label={HOME_FEED_TEXTS.addListing} icon="add" onPress={onAddListing} />
    </StateBlock>
  )
}
