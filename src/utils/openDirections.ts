import { Linking } from 'react-native'
import { toastService } from '../store/toastStore'

/** Opens the way to a point in the phone's maps. */
export function openDirections(latitude: number, longitude: number): void {
  Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`).catch(() => {
    toastService.show({ kind: 'error', title: 'تعذر فتح تطبيق الخرائط' })
  })
}
