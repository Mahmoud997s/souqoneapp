import { countAr } from '../../../utils/countAr'
import { isRental, isWanted } from './deal'
import { locationRows, MapField, PlaceField } from './LocationField'
import { LockedDealType } from './LockedDealType'
import { photosSummary } from './summaries'
import type { Block, Card, Choice, Field, FormStep, FormValues } from './types'
import { WhatsappField, whatsappRows } from './WhatsappField'

const isLocked = (values: FormValues) => Boolean((values as { isDealTypeLocked?: boolean }).isDealTypeLocked)

/** The choice of the ad's deal type, or what it stays as while the ad is rented. */
export const dealTypeBlocks = (options: readonly Choice[]): readonly Block[] => [
  { kind: 'cards', name: 'dealType', label: 'نوع الإعلان', options, when: (values) => !isLocked(values) },
  { kind: 'own', names: [], render: () => <LockedDealType options={options} />, when: isLocked },
]

/** Whether the price can be bargained over. */
export const NEGOTIABLE_FIELD: Field = { kind: 'switch', name: 'isPriceNegotiable', label: 'السعر قابل للتفاوض', hint: 'تظهر كلمة «قابل للتفاوض» على الإعلان', icon: 'tag', review: { label: 'التفاوض', on: 'قابل للتفاوض', off: 'سعر ثابت' } }

/** A sale's price, and whether it can be bargained over. */
export const SALE_PRICE_FIELDS: readonly Field[] = [{ kind: 'price', name: 'price', label: 'السعر' }, NEGOTIABLE_FIELD]

/** A rental's two prices, either of which will do; the captions stand over the boxes. */
export const rentPriceFields = (daily = 'باليوم', monthly = 'بالشهر'): readonly Field[] => [
  { kind: 'price', name: 'dailyPrice', label: 'باليوم', caption: daily, half: true, review: { empty: '' } },
  { kind: 'price', name: 'monthlyPrice', label: 'بالشهر', caption: monthly, half: true, review: { empty: '' } },
]

export const RENT_PRICE_FIELDS = rentPriceFields()

/** Two prices side by side, either of which will do. */
export const pricePairCard = (title: string, fields: readonly Field[]): Card => ({
  kind: 'card',
  id: 'rent',
  icon: 'coin',
  title,
  note: 'واحد على الأقل',
  fields,
})

/** A rental's prices; a section may name the card and the boxes in its own words. */
export const rentCard = (fields: readonly Field[] = RENT_PRICE_FIELDS, title = 'الإيجار'): Card => ({
  ...pricePairCard(title, fields),
  when: isRental,
})

/** The ad's title and description, limited as the section's contract says. */
export const aboutFields = (
  limits: Readonly<Record<string, { maxLength?: number }>>,
  placeholders: { title: string; description: string },
  isTitleWide = false,
): readonly Field[] => [
  { kind: 'text', name: 'title', label: 'عنوان الإعلان', placeholder: placeholders.title, maxLength: limits.title.maxLength!, review: { label: 'العنوان', isWide: isTitleWide } },
  { kind: 'text', name: 'description', label: 'الوصف', placeholder: placeholders.description, maxLength: limits.description.maxLength!, multiline: true },
]

/** The note on a card a wanted ad may leave empty, and every other ad must fill. */
export const requiredUnlessWanted = (values: FormValues) => (isWanted(values) ? 'اختياري' : 'مطلوب')

/** The note on a card of extras: how many were ticked, or that none need be. */
export const featuresNote = (words: Parameters<typeof countAr>[1]) => (values: FormValues) => {
  const count = (values as { features?: string[] }).features?.length ?? 0
  return count > 0 ? countAr(count, words) : 'اختياري'
}

const mapField = (title: string): Field => ({ kind: 'own', names: ['latitude', 'longitude'], render: () => <MapField title={title} />, rows: locationRows })

/**
 * Where the ad is. `mapTitle` heads the map of a section that lets a point be picked, and `more`
 * are the section's own fields about the place, above the map.
 */
export const locationCard = (mapTitle: string | null, more: readonly Field[] = []): Block => ({
  kind: 'card',
  id: 'location',
  icon: 'pin',
  title: 'الموقع',
  note: mapTitle ? 'الخريطة اختيارية' : undefined,
  fields: [
    { kind: 'own', names: ['governorateId', 'wilayaId'], render: () => <PlaceField /> },
    ...more,
    ...(mapTitle ? [mapField(mapTitle)] : []),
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
    if (isWanted(values)) return { title: 'ميزانيتك ومكانك', sub: 'يشوفها البائعين ويراسلونك' }
    const title = isRental(values) ? 'أسعار الإيجار ومكانك' : 'حدد سعرك ومكانك'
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
