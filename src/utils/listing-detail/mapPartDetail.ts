import { parseListingStatus } from './listingStatus'
import type {
  GalleryImage,
  PriceView,
  SellerView,
  SpecItemView,
} from '../../types/listingDetail.types'
import type { PartDetailViewModel } from '../../types/partDetailViewModel.types'
import {
  PART_CATEGORIES,
  PART_CONDITIONS,
  WARRANTY_DURATION_LABELS,
  QUANTITY_LABELS,
  VEHICLE_TYPE_LABELS,
} from '../../constants/parts'
import {
  formatMemberSince,
  formatRelativeTimeAr,
  parseDecimal,
} from './formatters'
import { stripMarkdown } from './stripMarkdown'
import { mapDetailLocation } from './mapDetailLocation'
import { formatListingPrice } from '../listingPrice'
import { currencySymbol, formatNumberWestern } from '../numberFormat'
import { resolveMakes, type MakeCatalog } from '../partMakes'

export interface MapPartDetailOptions {
  now?: Date
  /** Brands from the API, used to turn compatible make ids into names. */
  makesCatalog?: MakeCatalog
}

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

export function mapPartImages(rawImages?: unknown): GalleryImage[] {
  if (!Array.isArray(rawImages) || rawImages.length === 0) {
    return []
  }

  return rawImages
    .map((img: unknown, idx: number) => {
      if (typeof img === 'string') {
        return {
          id: String(idx),
          url: img,
          order: idx,
          isPrimary: idx === 0,
        }
      }
      if (img && typeof img === 'object') {
        const item = img as Record<string, unknown>
        const url = typeof item.url === 'string' ? item.url : typeof item.path === 'string' ? item.path : ''
        return {
          id: String(item.id ?? idx),
          url,
          order: typeof item.order === 'number' ? item.order : idx,
          isPrimary: Boolean(item.isPrimary ?? (idx === 0)),
        }
      }
      return null
    })
    .filter((img): img is GalleryImage => Boolean(img && img.url))
    .sort((a, b) => {
      if (a.isPrimary && !b.isPrimary) return -1
      if (!a.isPrimary && b.isPrimary) return 1
      return (a.order ?? 0) - (b.order ?? 0)
    })
}

export function mapPartSeller(raw: Record<string, unknown>): SellerView {
  const seller = (raw.seller ?? raw.user) as Record<string, unknown> | undefined

  const id = typeof seller?.id === 'string' ? seller.id : typeof seller?.id === 'number' ? String(seller.id) : ''
  const name =
    typeof seller?.displayName === 'string' && seller.displayName.trim()
      ? seller.displayName.trim()
      : typeof seller?.name === 'string' && seller.name.trim()
      ? seller.name.trim()
      : typeof seller?.username === 'string' && seller.username.trim()
      ? seller.username.trim()
      : 'البائع'

  const username = typeof seller?.username === 'string' ? seller.username : ''
  const avatarUrl = typeof seller?.avatarUrl === 'string' && seller.avatarUrl.trim() ? seller.avatarUrl.trim() : undefined
  const isVerified = Boolean(seller?.isVerified)
  const memberSinceLabel =
    typeof seller?.createdAt === 'string' ? formatMemberSince(seller.createdAt) : 'عضو في سوق ون'
  const accountType = typeof seller?.accountType === 'string' ? seller.accountType : undefined

  return {
    id,
    name,
    username,
    avatarUrl,
    isVerified,
    memberSinceLabel,
    accountType,
  }
}

export function mapPartDetailViewModel(
  rawInput: unknown,
  options?: MapPartDetailOptions
): PartDetailViewModel {
  const raw = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, unknown>

  const id = String(raw.id ?? '')
  const version = typeof raw.version === 'number' ? raw.version : 1
  const status = parseListingStatus(raw.status)

  const titleRaw = typeof raw.title === 'string' ? raw.title : typeof raw.partName === 'string' ? raw.partName : 'قطعة غيار'
  const title = stripMarkdown(titleRaw)
  const description = stripMarkdown(typeof raw.description === 'string' ? raw.description : '')

  // Part Category
  const partCategory = typeof raw.partCategory === 'string' ? raw.partCategory : 'OTHER'
  const foundCat = PART_CATEGORIES.find((c) => c.id.toUpperCase() === partCategory.toUpperCase())
  const partCategoryLabel = foundCat?.label ?? partCategory

  // Condition
  const condition = typeof raw.condition === 'string' && raw.condition.trim() ? raw.condition.trim() : undefined
  const foundCond = condition ? PART_CONDITIONS.find((c) => c.id.toUpperCase() === condition.toUpperCase()) : undefined
  const conditionLabel = condition ? (foundCond?.label ?? condition) : undefined

  // Part Number
  const partNumber = typeof raw.partNumber === 'string' && raw.partNumber.trim() ? raw.partNumber.trim() : undefined

  const originalityLabel = raw.isOriginal ? 'أصلي وكالة' : 'تجاري / بديل'

  // Only makes we can name are kept: an unknown id is hidden, never shown raw.
  const rawMakes = Array.isArray(raw.compatibleMakes) ? raw.compatibleMakes : []
  const compatibleMakesLabels = resolveMakes(rawMakes, options?.makesCatalog).labels
  const compatibleModels = Array.isArray(raw.compatibleModels) ? raw.compatibleModels.map((m) => String(m)) : []
  const compatibleVehicleTypesLabels = Array.isArray(raw.compatibleVehicleTypes)
    ? raw.compatibleVehicleTypes.map((t) => VEHICLE_TYPE_LABELS[String(t)] ?? String(t))
    : []

  const yearRangeLabel = formatPartYearRange(
    typeof raw.yearFrom === 'number' ? raw.yearFrom : undefined,
    typeof raw.yearTo === 'number' ? raw.yearTo : undefined,
  )

  const warrantyDuration =
    typeof raw.warrantyDuration === 'string' && raw.warrantyDuration.trim() ? raw.warrantyDuration.trim() : undefined
  const warrantyLabel = warrantyDuration
    ? (WARRANTY_DURATION_LABELS[warrantyDuration] ?? warrantyDuration)
    : raw.hasWarranty
      ? 'يوجد ضمان'
      : 'بدون ضمان'

  const quantity = typeof raw.quantity === 'string' && raw.quantity.trim() ? raw.quantity.trim() : undefined
  const quantityLabel = quantity ? (QUANTITY_LABELS[quantity] ?? quantity) : undefined

  const specRows: readonly (readonly [string, string, string | undefined])[] = [
    ['originality', 'النوع', originalityLabel],
    ['category', 'الفئة', partCategoryLabel],
    ['partNumber', 'رقم القطعة', partNumber],
    ['vehicleTypes', 'نوع المركبة', compatibleVehicleTypesLabels.join('، ')],
    ['yearRange', 'سنوات الصنع', yearRangeLabel],
    ['warranty', 'الضمان', warrantyLabel],
    ['quantity', 'الكمية', quantityLabel],
    ['condition', 'الحالة', conditionLabel],
  ]
  const specItems: SpecItemView[] = specRows.flatMap(([key, label, value]) => (value ? [{ key, label, value }] : []))

  // Price
  const parsedPrice = parseDecimal(raw.price)
  const amount = parsedPrice !== undefined ? parsedPrice : 0
  const isPriceNegotiable = Boolean(raw.isPriceNegotiable)
  const dealType =
    raw.dealType === 'SALE' || raw.dealType === 'WANTED' || raw.dealType === 'RENTAL'
      ? raw.dealType
      : undefined
  const formattedPrice = formatListingPrice({
    dealType,
    price: amount > 0 ? amount : undefined,
    budgetMin: typeof raw.budgetMin === 'number' || typeof raw.budgetMin === 'string' ? raw.budgetMin : undefined,
    budgetMax: typeof raw.budgetMax === 'number' || typeof raw.budgetMax === 'string' ? raw.budgetMax : undefined,
    currency: typeof raw.currency === 'string' ? raw.currency : undefined,
  })
  const price: PriceView = {
    amount: formattedPrice.amount,
    formattedAmount: formatNumberWestern(formattedPrice.amount),
    currency: currencySymbol(raw.currency),
    fullPriceLabel: formattedPrice.priceText,
    isNegotiable: isPriceNegotiable,
    dealType,
  }

  // Images, location, seller
  const images = mapPartImages(raw.images ?? raw.existingImages)
  const location = mapDetailLocation(raw)
  const seller = mapPartSeller(raw)

  const whatsappEnabled = Boolean(raw.whatsappEnabled)
  const postedAtLabel =
    typeof raw.createdAt === 'string' ? formatRelativeTimeAr(raw.createdAt, options?.now) : ''
  const viewCount = typeof raw.viewCount === 'number' && !isNaN(raw.viewCount) ? raw.viewCount : 0

  return {
    id,
    version,
    status,
    title,
    description,
    dealType,
    condition,
    conditionLabel,
    price,
    images,
    location,
    seller,
    whatsappEnabled,
    postedAtLabel,
    viewCount,
    partCategoryLabel,
    originalityLabel,
    compatibleMakesLabels,
    compatibleModels,
    compatibleVehicleTypesLabels,
    specItems,
  }
}
