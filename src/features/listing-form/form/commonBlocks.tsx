import { locationRows, MapField, PlaceField } from './LocationField'
import { LockedDealType } from './LockedDealType'
import { photosSummary } from './summaries'
import type { Block, Choice, Field, FormStep, FormValues } from './types'
import { WhatsappField, whatsappRows } from './WhatsappField'

const deal = (values: FormValues) => values as { dealType?: string; isDealTypeLocked?: boolean }
const isLocked = (values: FormValues) => Boolean(deal(values).isDealTypeLocked)

/** The choice of the ad's deal type, or what it stays as while the ad is rented. */
export const dealTypeBlocks = (options: readonly Choice[]): readonly Block[] => [
  { kind: 'cards', name: 'dealType', label: 'نوع الإعلان', options, when: (values) => !isLocked(values) },
  { kind: 'own', names: [], render: () => <LockedDealType options={options} />, when: isLocked },
]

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

/** The step of a section that asks for the price and the place together. */
export const priceAndPlaceStep = (summary: FormStep['summary'], blocks: readonly Block[]): FormStep => ({
  name: 'السعر',
  title: 'السعر والموقع',
  icon: 'coin',
  summary,
  headline: (values) => {
    const { dealType } = deal(values)
    if (dealType === 'WANTED') return { title: 'ميزانيتك ومكانك', sub: 'يشوفها البائعين ويراسلونك' }
    const title = dealType === 'RENTAL' ? 'أسعار الإيجار ومكانك' : 'حدد سعرك ومكانك'
    return { title, sub: 'السعر يظهر بالخط الكبير على إعلانك' }
  },
  blocks,
})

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
