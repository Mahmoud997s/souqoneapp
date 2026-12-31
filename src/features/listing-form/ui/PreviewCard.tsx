import { View } from 'react-native'
import { ListingCard } from '../../../components/cards/ListingCard'
import type { UnifiedCardItem } from '../../../types/unified-card.types'

const stay = () => undefined

/** The ad as the browse pages will draw it. It only shows; nothing in it is pressed. */
export function PreviewCard({ item }: { item: UnifiedCardItem }) {
  return (
    <View testID="ad-preview" pointerEvents="none">
      <ListingCard item={item} onPress={stay} />
    </View>
  )
}
