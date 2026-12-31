import { StatusBar, StyleSheet, View } from 'react-native'
import { router, Stack } from 'expo-router'
import { PublishSuccessView } from '../../../../components/publish/PublishSuccessView'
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
  const back = saved.isEdit ? () => router.replace('/profile/my-listings') : home

  return (
    <View style={s.successRoot}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" />
      <PublishSuccessView
        art={ART}
        title={saved.isEdit ? 'انحفظت التعديلات' : 'مبروك! إعلانك صار منشور'}
        subtitle={saved.isEdit ? 'التغييرات ظاهرة الحين.' : 'المهتمين في عُمان يقدرون يشوفونه ويراسلونك.'}
        primaryAction={{ label: 'شوف إعلانك', onPress: view, testID: 'publish-success-primary-btn' }}
        secondaryAction={
          onAnother
            ? { label: 'أضف سيارة ثانية', onPress: onAnother, testID: 'publish-success-secondary-btn' }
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
