import { CARD_PROVIDER_TYPE_SHORT, CARD_SERVICE_TYPE_SHORT } from '../../../constants/cardShortLabels'
import { SERVICE_TYPE_LABELS } from '../../../constants/services'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { getServicePriceLabel } from '../../../utils/cardItemHelpers'
import { getServiceOpenState } from '../../../utils/serviceOpenNow'
import type { CardContent } from './cardModel'

/** The same words as the "MOBILE" provider type, so the card says it once. */
const MOBILE = CARD_PROVIDER_TYPE_SHORT.MOBILE

export function serviceCardContent(item: UnifiedCardItem): CardContent {
  const { serviceType, providerType, isHomeService } = item
  return {
    title: item.title,
    priceLabel: getServicePriceLabel(item),
    isNegotiable: false,
    marks: {
      MOBILE: isHomeService ? MOBILE : undefined,
      OPEN: getServiceOpenState(item) === 'open' ? 'مفتوح الآن' : undefined,
    },
    specs: [
      {
        icon: 'build-outline',
        label: serviceType && (CARD_SERVICE_TYPE_SHORT[serviceType] || SERVICE_TYPE_LABELS[serviceType] || serviceType),
      },
      { icon: 'navigate-outline', label: isHomeService ? MOBILE : null },
      { icon: 'storefront-outline', label: providerType && (CARD_PROVIDER_TYPE_SHORT[providerType] || providerType) },
    ],
    placeholderIcon: 'build-outline',
    shareName: 'هذه الخدمة',
  }
}
