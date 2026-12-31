import { router } from 'expo-router'
import type { ListingForm } from '../../../store/listingDraftStore'
import type { SavedListing } from '../save/useSaveListing'
import type { ListingSection } from '../section'
import { SuccessPage } from './SuccessPage'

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
  const myListings = () => router.replace('/profile/my-listings')

  return (
    <SuccessPage
      art={art.published}
      title={saved.isEdit ? 'انحفظت التعديلات' : 'مبروك! إعلانك صار منشور'}
      subtitle={saved.isEdit ? 'التغييرات ظاهرة الحين.' : 'المهتمين في عُمان يقدرون يشوفونه ويراسلونك.'}
      view={{ label: 'شوف إعلانك', onPress: view }}
      another={onAnother ? { label: words.addAnother, onPress: onAnother } : undefined}
      leave={onAnother ? { label: 'الرئيسية', onPress: home } : { label: 'رجوع لإعلاناتي', onPress: myListings }}
    />
  )
}
