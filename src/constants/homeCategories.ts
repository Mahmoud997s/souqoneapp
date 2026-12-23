import type { MaterialCommunityIcons } from '@expo/vector-icons'

export interface HomeCategory {
  id: 'cars' | 'services' | 'parts' | 'equipment' | 'buses' | 'operators'
  label: string
  /** Its browse page. */
  route: string
  icon: keyof typeof MaterialCommunityIcons.glyphMap
  /** A picture that ships with the app. */
  image: number
}

/**
 * The app's sections, in the order the home shows them. The home's rings, grid, bar and
 * filters, and links from outside, all read this one list.
 */
export const HOME_CATEGORIES: readonly HomeCategory[] = [
  { id: 'cars', label: 'سيارات', route: '/cars/browse', icon: 'car', image: require('../../assets/images/home/cars.webp') },
  { id: 'services', label: 'خدمات', route: '/services/browse', icon: 'wrench', image: require('../../assets/images/home/services.webp') },
  { id: 'parts', label: 'قطع غيار', route: '/parts/browse', icon: 'cog', image: require('../../assets/images/home/parts.webp') },
  { id: 'equipment', label: 'معدات', route: '/equipment/browse', icon: 'excavator', image: require('../../assets/images/home/equipment.webp') },
  { id: 'buses', label: 'حافلات', route: '/buses/browse', icon: 'bus', image: require('../../assets/images/home/buses.webp') },
  {
    id: 'operators',
    label: 'المشغلين',
    route: '/equipment/operators/browse',
    icon: 'account-hard-hat',
    image: require('../../assets/images/home/operators.webp'),
  },
]
