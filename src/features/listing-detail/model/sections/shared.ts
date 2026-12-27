import { getDealTypeLabel } from '../../../../constants/options/dealType'
import type { BaseDetailViewModel, PriceView, SpecItemView, SpecSectionView } from '../../../../types/listingDetail.types'
import { extractModerationHiddenInfo } from '../../../../utils/moderationErrors'
import { normalizeArabicIndicDigits } from '../../../../utils/numberFormat'
import type { Fact, FeatureList, IconName, LabelValue, Place, SummaryPrice, Tag } from '../detailPage.types'
import type { SafetyAdvice, SectionContent } from '../sectionContent.types'
import { COUNT_WORDS } from '../../../../utils/countWords'

export const SPECS_TITLE = 'المواصفات الفنية'

export function extraFeatures(items: readonly string[]): FeatureList {
  return { title: 'الميزات الإضافية', unit: COUNT_WORDS.feature, items }
}

/** On a request the reader is the one who supplies, and its owner the one who buys. */
export function dealSafety(dealType: string | undefined, buyer: SafetyAdvice, seller: SafetyAdvice): SectionContent['safety'] {
  return dealType === 'WANTED' ? { buyer: seller, owner: buyer } : { buyer, owner: seller }
}

/** What is read off a mapped ad to fill the parts every section shares. */
type SharedSource = Pick<
  BaseDetailViewModel,
  'id' | 'images' | 'whatsappEnabled' | 'status' | 'title' | 'description' | 'location' | 'seller' | 'postedAtLabel' | 'viewCount'
> & { price: Pick<PriceView, 'isNegotiable'> }

/** What every section reads from its ad the same way. */
export type SharedContent = Pick<
  SectionContent,
  | 'id'
  | 'images'
  | 'whatsappEnabled'
  | 'status'
  | 'hiddenByModeration'
  | 'moderationReason'
  | 'createdAt'
  | 'description'
  | 'place'
  | 'seller'
  | 'summary'
>

const DEAL_ICONS: Partial<Record<string, IconName>> = {
  SALE: 'pricetag-outline',
  RENTAL: 'calendar-outline',
  WANTED: 'search-outline',
}

const PRICE_CAPTIONS: Partial<Record<string, string>> = {
  SALE: 'السعر المطلوب',
  RENTAL: 'سعر الإيجار',
  WANTED: 'الميزانية المتوقعة',
}

export function priceCaption(dealType: string | undefined): string {
  return PRICE_CAPTIONS[dealType ?? ''] ?? 'السعر المطلوب'
}

/** What kind of deal it is, then the state of what is offered. */
export function dealTags(dealType: string | undefined, condition: string | undefined, hasContract = false): Tag[] {
  const tags: Tag[] = []
  const deal = getDealTypeLabel(dealType, hasContract)
  if (deal) tags.push({ label: deal, icon: hasContract ? 'document-text-outline' : DEAL_ICONS[dealType ?? ''] })
  if (condition) tags.push({ label: condition })
  return tags
}

/** The items of the named sections of a mapped ad, in their order. */
export function itemsOf(sections: readonly SpecSectionView[], ...titles: string[]): SpecItemView[] {
  return sections.filter((section) => titles.includes(section.title)).flatMap((section) => section.items)
}

/** The rows that have something to say. */
export function presentRows(rows: readonly (readonly [string, string | null | undefined])[]): LabelValue[] {
  return rows.flatMap(([label, value]) => (value ? [{ label, value }] : []))
}

/** The quick facts that have something to say, each under its sign. */
export function presentFacts(facts: readonly (readonly [IconName, string, string | null | undefined])[]): Fact[] {
  return facts.flatMap(([icon, label, value]) => (value ? [{ icon, label, value }] : []))
}

export function labelValues(items: readonly SpecItemView[]): LabelValue[] {
  return items.map(({ label, value }) => ({ label, value }))
}

/** A day as the calendar writes it, or null when there is none to write. */
export function calendarDate(isoDate: string | undefined): string | null {
  if (!isoDate) return null
  const date = new Date(isoDate.trim())
  if (isNaN(date.getTime())) return null
  return `${date.getUTCFullYear()}/${String(date.getUTCMonth() + 1).padStart(2, '0')}/${String(date.getUTCDate()).padStart(2, '0')}`
}

function placeOf({ location }: SharedSource): Place | null {
  const { governorateName, wilayaName, fullLocationText, latitude, longitude } = location
  const text = normalizeArabicIndicDigits(fullLocationText)
  const point = latitude !== undefined && longitude !== undefined ? { latitude, longitude } : undefined
  // The country's name alone says nothing about where the ad is.
  return governorateName || wilayaName || point ? { text, point } : null
}

export function sharedContent(
  vm: SharedSource,
  raw: { createdAt?: string | null },
  tags: readonly Tag[],
  price: Pick<SummaryPrice, 'caption' | 'text' | 'range'>,
): SharedContent {
  const moderation = extractModerationHiddenInfo(raw)
  return {
    id: vm.id,
    images: vm.images,
    whatsappEnabled: vm.whatsappEnabled,
    status: vm.status,
    hiddenByModeration: moderation.hiddenByModeration,
    moderationReason: moderation.moderationReason,
    createdAt: raw.createdAt ?? null,
    description: vm.description,
    place: placeOf(vm),
    seller: vm.seller,
    summary: {
      tags,
      title: vm.title,
      price: { ...price, isNegotiable: vm.price.isNegotiable },
      place: normalizeArabicIndicDigits(vm.location.fullLocationText),
      postedAt: vm.postedAtLabel,
      views: vm.viewCount,
    },
  }
}
