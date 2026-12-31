import { LocationField, locationRows } from './LocationField'
import { photosSummary } from './summaries'
import type { Block, Field, FormStep } from './types'
import { WhatsappField, whatsappRows } from './WhatsappField'

/** A sale's price, and whether it can be bargained over. */
export const SALE_PRICE_FIELDS: readonly Field[] = [
  { kind: 'price', name: 'price', label: 'السعر' },
  { kind: 'switch', name: 'isPriceNegotiable', label: 'السعر قابل للتفاوض', hint: 'تظهر كلمة «قابل للتفاوض» على الإعلان', icon: 'pricetag-outline' },
]

/** A rental's two prices, either of which will do. */
export const RENT_PRICE_FIELDS: readonly Field[] = [
  { kind: 'number', name: 'dailyPrice', label: 'باليوم', unit: 'ر.ع', placeholder: '0', maxLength: 6, decimal: true },
  { kind: 'number', name: 'monthlyPrice', label: 'بالشهر', unit: 'ر.ع', placeholder: '0', maxLength: 7, decimal: true },
]

/** Where the ad is; `more` are the section's own fields about the place. */
export const locationCard = (mapTitle: string, more: readonly Field[] = []): Block => ({
  kind: 'card',
  id: 'location',
  icon: 'location-outline',
  title: 'الموقع',
  fields: [
    { kind: 'own', names: ['governorateId', 'wilayaId'], render: () => <LocationField mapTitle={mapTitle} />, rows: locationRows },
    ...more,
  ],
})

export const WHATSAPP_BLOCK: Block = { kind: 'own', names: ['whatsappEnabled'], render: () => <WhatsappField />, rows: whatsappRows }

/** Every section's photos step; `render` draws the section's photo field. */
export const photosStep = (render: () => React.ReactNode): FormStep => ({
  name: 'الصور',
  title: 'الصور',
  icon: 'camera-outline',
  summary: photosSummary,
  isPhotos: true,
  headline: () => ({ title: 'صور واضحة تفرق', sub: 'الصورة الأولى هي اللي تظهر للناس في البحث' }),
  blocks: [{ kind: 'own', names: ['images'], render }],
})
