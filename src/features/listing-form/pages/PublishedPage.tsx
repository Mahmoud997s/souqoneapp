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

  return (
    <View style={s.successRoot}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" />
      <PublishSuccessView
        art={art.published}
        title={saved.isEdit ? 'انحفظت التعديلات' : 'مبروك! إعلانك صار منشور'}
        subtitle={saved.isEdit ? 'التغييرات ظاهرة الحين.' : 'المهتمين في عُمان يقدرون يشوفونه ويراسلونك.'}
        primaryAction={{ label: 'شوف إعلانك', onPress: view, testID: 'publish-success-primary-btn' }}
        secondaryAction={
          onAnother
            ? { label: words.addAnother, onPress: onAnother, testID: 'publish-success-secondary-btn' }
            : { label: 'رجوع لإعلاناتي', onPress: back, testID: 'publish-success-secondary-btn' }
        }
        tertiaryAction={onAnother ? { label: 'الرئيسية', onPress: home, testID: 'publish-success-tertiary-btn' } : undefined}
        onHardwareBack={() => {
          back()
          return true
        }}
      />
    </View>
  )
}

const s = StyleSheet.create({ successRoot: { flex: 1 } })
