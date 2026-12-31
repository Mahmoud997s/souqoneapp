import {
  PART_CATEGORIES,
  PART_CONDITIONS,
  QUANTITY_LABELS,
  VEHICLE_TYPE_LABELS,
  WARRANTY_DURATION_LABELS,
} from '../../../../constants/parts'
import type { GalleryImage, PriceView, SellerView, SpecItemView } from '../../../../types/listingDetail.types'
import type { PartDetailViewModel } from '../../../../types/partDetailViewModel.types'
import { formatListingPrice } from '../../../../utils/listingPrice'
import { currencySymbol } from '../../../../utils/numberFormat'
import { resolveMakes, type MakeCatalog } from '../../../../utils/partMakes'
import { parseDecimal } from '../../../../utils/listing-detail/formatters'
import { formatRelativeTimeAr } from '../../../../utils/timeAgo'
import { parseListingStatus } from '../../../../utils/listing-detail/listingStatus'
import { mapDetailLocation } from './mapDetailLocation'
import { imagesOf, labelOf, numberOf, sellerOf, specItemsOf, stringsOf, textOf, type RawImage } from './mapShared'
import { stripMarkdown } from './stripMarkdown'

export interface MapPartDetailOptions {
  now?: Date
  /** Brands from the API, used to turn compatible make ids into names. */
  makesCatalog?: MakeCatalog
}

type RawPart = Record<string, unknown>

const isObject = (value: unknown): value is RawPart => value !== null && typeof value === 'object'

const objectOf = (value: unknown): RawPart => (isObject(value) ? value : {})

export function formatPartYearRange(from?: number | null, to?: number | null): string | undefined {
  const hasFrom = typeof from === 'number' && !isNaN(from) && from > 0
  const hasTo = typeof to === 'number' && !isNaN(to) && to > 0

  if (hasFrom && hasTo) {
    if (from === to) return `${from}`
    return `من ${from} إلى ${to}`
  }
  if (hasFrom) return `من سنة ${from}`
  if (hasTo) return `حتى سنة ${to}`
  return undefined
}

/** A photo the server sends as its address alone, or as a row with its address. */
function rawImageOf(image: unknown, index: number): RawImage {
  const row = typeof image === 'string' ? { url: image } : objectOf(image)
  return {
    id: String(row.id ?? index),
    url: textOf(row.url) ?? textOf(row.path) ?? '',
    order: numberOf(row.order) ?? index,
    isPrimary: Boolean(row.isPrimary ?? index === 0),
  }
}

export function mapPartImages(rawImages?: unknown): GalleryImage[] {
  const images = Array.isArray(rawImages) ? rawImages.map(rawImageOf) : []
  return imagesOf(images.filter(({ url }) => url))
}

export function mapPartSeller(raw: RawPart): SellerView {
  return sellerOf(objectOf(raw.seller ?? raw.user), 'البائع')
}

/** What the part fits. */
function fitmentOf(raw: RawPart, catalog: MakeCatalog | undefined) {
  const makes = Array.isArray(raw.compatibleMakes) ? raw.compatibleMakes : []
  return {
    // Only makes we can name are kept: an unknown id is hidden, never shown raw.
    compatibleMakesLabels: resolveMakes(makes, catalog).labels,
    compatibleModels: Array.isArray(raw.compatibleModels) ? raw.compatibleModels.map((model) => String(model)) : [],
    compatibleVehicleTypesLabels: stringsOf(raw.compatibleVehicleTypes).map((type) => VEHICLE_TYPE_LABELS[type] ?? type),
  }
}

function warrantyOf(raw: RawPart): string {
  // The switch decides: an ad saved before the server cleared it can still hold a length.
  if (!raw.hasWarranty) return 'بدون ضمان'
  const duration = textOf(raw.warrantyDuration)
  return duration ? (WARRANTY_DURATION_LABELS[duration] ?? duration) : 'يوجد ضمان'
}

/** The words of the part's kind, its source and its state. */
function kindOf(raw: RawPart) {
  const category = textOf(raw.partCategory) ?? 'OTHER'
  return {
    partCategoryLabel: labelOf(PART_CATEGORIES, category) ?? category,
    originalityLabel: raw.isOriginal ? 'أصلي وكالة' : 'تجاري / بديل',
    conditionLabel: labelOf(PART_CONDITIONS, raw.condition),
  }
}

function specItems(raw: RawPart, kind: ReturnType<typeof kindOf>, vehicleTypes: readonly string[]): SpecItemView[] {
  const quantity = textOf(raw.quantity)
  return specItemsOf([
    ['originality', 'النوع', kind.originalityLabel],
    ['category', 'الفئة', kind.partCategoryLabel],
    ['partNumber', 'رقم القطعة', textOf(raw.partNumber)],
    ['vehicleTypes', 'نوع المركبة', vehicleTypes.join('، ')],
    ['yearRange', 'سنوات الصنع', formatPartYearRange(numberOf(raw.yearFrom), numberOf(raw.yearTo))],
    ['warranty', 'الضمان', warrantyOf(raw)],
    ['quantity', 'الكمية', quantity ? (QUANTITY_LABELS[quantity] ?? quantity) : undefined],
    ['condition', 'الحالة', kind.conditionLabel],
  ])
}

const boundOf = (value: unknown) => (typeof value === 'number' || typeof value === 'string' ? value : undefined)

function priceOfPart(raw: RawPart, dealType: PartDetailViewModel['dealType']): PriceView {
  const amount = parseDecimal(raw.price) ?? 0
  const written = formatListingPrice({
    dealType,
    price: amount > 0 ? amount : undefined,
    budgetMin: boundOf(raw.budgetMin),
    budgetMax: boundOf(raw.budgetMax),
    currency: typeof raw.currency === 'string' ? raw.currency : undefined,
  })
  return {
    amount: written.amount,
    currency: currencySymbol(raw.currency),
    fullPriceLabel: written.priceText,
    isNegotiable: Boolean(raw.isPriceNegotiable),
  }
}

const DEAL_TYPES = ['SALE', 'WANTED', 'RENTAL'] as const

/** The part's answer as its page reads it. */
export function mapPartDetailViewModel(rawInput: unknown, options?: MapPartDetailOptions): PartDetailViewModel {
  const raw = objectOf(rawInput)
  const dealType = DEAL_TYPES.find((deal) => deal === raw.dealType)
  const kind = kindOf(raw)
  const fitment = fitmentOf(raw, options?.makesCatalog)
  const createdAt = textOf(raw.createdAt)
  return {
    id: String(raw.id ?? ''),
    version: numberOf(raw.version) ?? 1,
    status: parseListingStatus(raw.status),
    title: stripMarkdown(textOf(raw.title) ?? textOf(raw.partName) ?? 'قطعة غيار'),
    description: stripMarkdown(textOf(raw.description) ?? ''),
    dealType,
    price: priceOfPart(raw, dealType),
    images: mapPartImages(raw.images ?? raw.existingImages),
    location: mapDetailLocation(raw),
    seller: mapPartSeller(raw),
    whatsappEnabled: Boolean(raw.whatsappEnabled),
    postedAtLabel: createdAt ? formatRelativeTimeAr(createdAt, options?.now) : '',
    viewCount: numberOf(raw.viewCount) ?? 0,
    ...kind,
    ...fitment,
    specItems: specItems(raw, kind, fitment.compatibleVehicleTypesLabels),
  }
}
