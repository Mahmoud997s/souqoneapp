import { router } from 'expo-router'
import { SuccessPage } from '../../pages/SuccessPage'
import type { SavedCar } from './useSaveCar'

interface CarPublishedProps {
  saved: SavedCar
  /** Back to an empty form for another ad; absent after an edit. */
  onAnother?: () => void
}

const ART = require('../../../../../assets/images/browse/banner-cars.webp')

/** What stands after the ad is published or its edit saved. */
export function CarPublished({ saved, onAnother }: CarPublishedProps) {
  const view = () => router.replace(saved.listingId ? `/cars/${saved.listingId}` : '/cars/browse')
  const home = () => router.replace('/')
  const myListings = () => router.replace('/profile/my-listings')

  return (
    <SuccessPage
      art={ART}
      title={saved.isEdit ? 'انحفظت التعديلات' : 'مبروك! إعلانك صار منشور'}
      subtitle={saved.isEdit ? 'التغييرات ظاهرة الحين.' : 'المهتمين في عُمان يقدرون يشوفونه ويراسلونك.'}
      view={{ label: 'شوف إعلانك', onPress: view }}
      another={onAnother ? { label: 'أضف سيارة ثانية', onPress: onAnother } : undefined}
      leave={onAnother ? { label: 'الرئيسية', onPress: home } : { label: 'رجوع لإعلاناتي', onPress: myListings }}
    />
  )
}
