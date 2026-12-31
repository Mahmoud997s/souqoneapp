import { StatusBar, StyleSheet, View } from 'react-native'
import { router, Stack } from 'expo-router'
import { PublishSuccessView } from '../../../components/publish/PublishSuccessView'
import type { ListingForm } from '../../../store/listingDraftStore'
import type { SavedListing } from '../save/useSaveListing'
import type { ListingSection } from '../section'

interface PublishedPageProps<Form extends ListingForm> {
  section: ListingSection<Form>
  saved: SavedListing
  /** Back to an empty form for another ad; absent after an edit. */
  onAnother?: () => void
}

/** What stands after the ad is published or its edit saved. */
export function PublishedPage<Form extends ListingForm>({ section, saved, onAnother }: PublishedPageProps<Form>) {
  const { routes, words, art } = section
  const view = () => router.replace(saved.listingId ? routes.view(saved.listingId) : routes.browse)
  const home = () => router.replace('/')
  const back = saved.isEdit ? () => router.replace('/profile/my-listings') : home
  // After a new ad: another one, where an account may hold several, then home.
  const another = onAnother && words.addAnother ? { label: words.addAnother, onPress: onAnother } : null
  const goHome = { label: 'الرئيسية', onPress: home }
  const second = saved.isEdit ? { label: 'رجوع لإعلاناتي', onPress: back } : (another ?? goHome)
  const third = another ? goHome : null

  return (
    <View style={s.successRoot}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" />
      <PublishSuccessView
        art={art.published}
        title={saved.isEdit ? 'انحفظت التعديلات' : words.published}
        subtitle={saved.isEdit ? 'التغييرات ظاهرة الحين.' : 'المهتمين في عُمان يقدرون يشوفونه ويراسلونك.'}
        primaryAction={{ label: words.view, onPress: view, testID: 'publish-success-primary-btn' }}
        secondaryAction={{ ...second, testID: 'publish-success-secondary-btn' }}
        tertiaryAction={third ? { ...third, testID: 'publish-success-tertiary-btn' } : undefined}
        onHardwareBack={() => {
          back()
          return true
        }}
      />
    </View>
  )
}

const s = StyleSheet.create({ successRoot: { flex: 1 } })
