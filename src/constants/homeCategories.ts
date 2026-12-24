import type { MaterialCommunityIcons } from '@expo/vector-icons'
import { SECTION_NAMES, type SectionId } from './sectionNames'

export interface HomeCategory {
  id: SectionId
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
  { id: 'cars', label: SECTION_NAMES.cars, route: '/cars/browse', icon: 'car', image: require('../../assets/images/home/cars.webp') },
  { id: 'services', label: SECTION_NAMES.services, route: '/services/browse', icon: 'wrench', image: require('../../assets/images/home/services.webp') },
  { id: 'parts', label: SECTION_NAMES.parts, route: '/parts/browse', icon: 'cog', image: require('../../assets/images/home/parts.webp') },
  { id: 'equipment', label: SECTION_NAMES.equipment, route: '/equipment/browse', icon: 'excavator', image: require('../../assets/images/home/equipment.webp') },
  { id: 'buses', label: SECTION_NAMES.buses, route: '/buses/browse', icon: 'bus', image: require('../../assets/images/home/buses.webp') },
  {
    id: 'operators',
    label: SECTION_NAMES.operators,
    route: '/equipment/operators/browse',
    icon: 'account-hard-hat',
    image: require('../../assets/images/home/operators.webp'),
  },
]
