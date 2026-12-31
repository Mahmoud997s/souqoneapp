import { StatusBar, StyleSheet, View } from 'react-native'
import { router, Stack } from 'expo-router'
import { PublishSuccessView } from '../../../../components/publish/PublishSuccessView'
import { useCarWizardStore } from '../../../../store/carWizardStore'
import type { SavedCar } from './useSaveCar'

interface CarPublishedProps {
  saved: SavedCar
  /** Back to an empty form for another ad. */
  onAnother: () => void
}

/** What stands after the ad is published or its edit saved. */
export function CarPublished({ saved, onAnother }: CarPublishedProps) {
  const leave = (go: () => void) => () => {
    useCarWizardStore.getState().resetForm()
    go()
  }
  const view = () => router.replace(saved.listingId ? `/cars/${saved.listingId}` : '/cars/browse')
  const home = () => router.replace('/')

  return (
    <View style={s.successRoot}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" />
      <PublishSuccessView
        title={saved.isEdit ? 'تم حفظ التعديلات بنجاح!' : 'تم نشر إعلانك بنجاح!'}
        subtitle={
          saved.isEdit
            ? 'تم تحديث بيانات السيارة بنجاح في سوق ون.'
            : 'إعلان سيارتك متاح الآن للمشترين في سوق ون بسلطنة عُمان. يمكنك متابعة المشاهدات والرسائل من لوحة تحكمك.'
        }
        primaryAction={{ label: 'عرض الإعلان', onPress: leave(view), testID: 'publish-success-primary-btn' }}
        secondaryAction={{
          label: saved.isEdit ? 'الرجوع' : 'إضافة سيارة أخرى',
          onPress: leave(saved.isEdit ? () => router.back() : onAnother),
          testID: 'publish-success-secondary-btn',
        }}
        tertiaryAction={{ label: 'العودة للرئيسية', onPress: leave(home), testID: 'publish-success-tertiary-btn' }}
        onHardwareBack={() => {
          leave(saved.isEdit ? () => router.back() : home)()
          return true
        }}
      />
    </View>
  )
}

const s = StyleSheet.create({ successRoot: { flex: 1 } })
