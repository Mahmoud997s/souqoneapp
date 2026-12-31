import { locationRows, MapField, PlaceField } from './LocationField'
import { photosSummary } from './summaries'
import type { Block, Field, FormStep } from './types'
import { WhatsappField, whatsappRows } from './WhatsappField'

/** A sale's price, and whether it can be bargained over. */
export const SALE_PRICE_FIELDS: readonly Field[] = [
  { kind: 'price', name: 'price', label: 'السعر' },
  { kind: 'switch', name: 'isPriceNegotiable', label: 'السعر قابل للتفاوض', hint: 'تظهر كلمة «قابل للتفاوض» على الإعلان', icon: 'tag', review: { label: 'التفاوض', on: 'قابل للتفاوض', off: 'سعر ثابت' } },
]

/** A rental's two prices, either of which will do; the captions stand over the boxes. */
export const rentPriceFields = (daily = 'باليوم', monthly = 'بالشهر'): readonly Field[] => [
  { kind: 'price', name: 'dailyPrice', label: 'باليوم', caption: daily, half: true, review: { empty: '' } },
  { kind: 'price', name: 'monthlyPrice', label: 'بالشهر', caption: monthly, half: true, review: { empty: '' } },
]

export const RENT_PRICE_FIELDS = rentPriceFields()

/** Where the ad is; `more` are the section's own fields about the place, above the map. */
export const locationCard = (mapTitle: string, more: readonly Field[] = []): Block => ({
  kind: 'card',
  id: 'location',
  icon: 'pin',
  title: 'الموقع',
  note: 'الخريطة اختيارية',
  fields: [
    { kind: 'own', names: ['governorateId', 'wilayaId'], render: () => <PlaceField /> },
    ...more,
    { kind: 'own', names: ['latitude', 'longitude'], render: () => <MapField title={mapTitle} />, rows: locationRows },
  ],
})

export const CONTACT_CARD: Block = {
  kind: 'card',
  id: 'contact',
  icon: 'chat',
  title: 'التواصل',
  fields: [{ kind: 'own', names: ['whatsappEnabled'], render: () => <WhatsappField />, rows: whatsappRows }],
}

/** Every section's photos step; `render` draws the section's photo field. */
export const photosStep = (render: () => React.ReactNode): FormStep => ({
  name: 'الصور',
  title: 'الصور',
  icon: 'cam',
  summary: photosSummary,
  isPhotos: true,
  headline: () => ({ title: 'صور واضحة تفرق', sub: 'الصورة الأولى هي اللي تظهر للناس في البحث' }),
  blocks: [{ kind: 'own', names: ['images'], render }],
})
