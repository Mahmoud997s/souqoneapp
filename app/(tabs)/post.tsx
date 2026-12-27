import { useEffect } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { ListingStates } from '../../src/components/states/ListingStates'
import { postEntryRoute } from '../../src/navigation/listingRoutes'

export default function LegacyPostTabRedirect() {
  useEffect(() => {
    router.replace(postEntryRoute())
  }, [])

  return (
    <View style={{ flex: 1 }} testID="legacy-post-tab-redirect">
      <ListingStates kind="loading" />
    </View>
  )
}
