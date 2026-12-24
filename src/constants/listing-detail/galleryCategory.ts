import type { Ionicons } from '@expo/vector-icons'

/** The kind of ad a gallery shows: it says which picture stands in for a missing photo. */
export type GalleryCategory = 'cars' | 'buses' | 'equipment' | 'operators' | 'parts' | 'services'

export const GALLERY_CATEGORY_ICONS: Record<GalleryCategory, keyof typeof Ionicons.glyphMap> = {
  cars: 'car-sport-outline',
  buses: 'bus-outline',
  equipment: 'construct-outline',
  operators: 'person-circle-outline',
  parts: 'hardware-chip-outline',
  services: 'build-outline',
}
