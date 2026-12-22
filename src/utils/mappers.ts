import { UnifiedCardItem } from '../types/unified-card.types'
import { GOVERNORATE_OPTIONS, FilterOption } from '../constants/filters'
import { POST_GOVERNORATES, POST_CITIES_BY_GOVERNORATE, OMAN_LOCATIONS } from '../constants/locations'
import { PRICE_ON_REQUEST, parsePriceAmount } from './numberFormat'
import { extractListingOwnerId } from './isOwnListing'
import { formatListingPrice, type FormattedListingPrice } from './listingPrice'
import type { OperatorCardSource } from '../types/equipment.types'
import { readObjectField } from './readObjectField'

function toCardPriceFields(
  formatted: FormattedListingPrice,
  isBudgetRange: boolean,
  hasExplicitRentalPeriod = true,
): { price?: number; priceText?: string; priceLabel?: string } {
  if (formatted.amount <= 0) {
    return { priceText: formatted.priceText }
  }
  return {
    price: formatted.amount,
    priceLabel: hasExplicitRentalPeriod ? formatted.priceLabel : undefined,
    priceText: isBudgetRange ? formatted.priceText : undefined,
  }
}

export function translateEnum(value: string | undefined | null, options: FilterOption[]): string {
  if (!value) return '';
  const opt = options.find(o => o.value.toUpperCase() === value.toUpperCase());
  return opt ? opt.labelAr : value;
}

import { getStrictGovernorate } from './omanLocationMapper';

export function resolveLocationGov(code: string | undefined): string {
  return getStrictGovernorate(code);
}

function extractImages(images: any): string[] {
  return (images ?? []).map((img: any) =>
    typeof img === 'string' ? img : img?.url ?? img?.path ?? ''
  ).filter(Boolean)
}

function urlOrPath(entry: unknown): string {
  if (typeof entry === 'string') return entry
  if (!entry || typeof entry !== 'object') return ''
  const { url, path } = entry as { url?: unknown; path?: unknown }
  const resolved = url || path
  return typeof resolved === 'string' ? resolved : ''
}

/**
 * The pictures a card shows. Same rule the cards used to apply to the row:
 * the image list; if it yields nothing, the list read as `url || path`;
 * only a row with no list falls back to its single `imageUrl`, then `image`.
 */
function extractCardImages(
  item: { images?: unknown; imageUrl?: unknown; image?: unknown } | null | undefined,
): string[] {
  const list = extractImages(item?.images)
  if (list.length > 0) return list
  const rowList = item?.images
  if (Array.isArray(rowList) && rowList.length > 0) return rowList.map(urlOrPath).filter(Boolean)
  const single = item?.imageUrl || item?.image
  return single ? [urlOrPath(single)].filter(Boolean) : []
}

/**
 * Shared single-source image count resolver across all 5 main vertical mappers.
 * Prefers explicit backend counts (`_count.images` / `imageCount`), falling back to
 * loaded `images.length` only when at least 1 image is present.
 */
export function extractImageCount(item: Record<string, unknown> | null | undefined): number | undefined {
  if (!item || typeof item !== 'object') return undefined
  const raw = (item.raw && typeof item.raw === 'object' ? item.raw : undefined) as Record<string, unknown> | undefined
  const itemCountObj = (item._count && typeof item._count === 'object' ? item._count : undefined) as Record<string, unknown> | undefined
  const rawCountObj = (raw?._count && typeof raw._count === 'object' ? raw._count : undefined) as Record<string, unknown> | undefined

  const candidates = [
    item.imageCount,
    raw?.imageCount,
    itemCountObj?.images,
    rawCountObj?.images,
  ]
  for (const c of candidates) {
    if (typeof c === 'number' && Number.isFinite(c) && c > 0) {
      return c
    }
  }
  const imgs = Array.isArray(item.images) ? item.images : Array.isArray(raw?.images) ? raw.images : []
  return imgs.length > 0 ? imgs.length : undefined
}

/**
 * Single source for the seller facts every card needs. The server nests the owner
 * under `seller` (cars, parts) or `user` (buses, equipment, services, operators);
 * this is the only place that knows about both keys. Fields are flat on purpose
 * (see `UnifiedCardItem`), and a missing name/avatar stays `undefined`.
 */
function resolveSellerFields(
  item: any,
): Pick<UnifiedCardItem, 'sellerId' | 'sellerName' | 'sellerAvatarUrl' | 'isVerified' | 'ownerId' | 'isOwn'> {
  const seller = item?.seller ?? item?.user
  const text = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)
  return {
    sellerId: text(seller?.id),
    sellerName: text(seller?.displayName) ?? text(seller?.username),
    sellerAvatarUrl: text(seller?.avatarUrl),
    // `item.isVerified` (listing-level) is kept as a fallback: buses and services used to
    // read it from `raw` before the owner object, so dropping it would lose that case.
    isVerified: seller?.isVerified ?? item?.isVerified ?? false,
    ownerId: extractListingOwnerId(item) ?? undefined,
    isOwn: typeof item?.isOwn === 'boolean' ? item.isOwn : undefined,
  }
}

import { formatOmanLocation } from './omanLocationMapper';

/**
 * Translates raw API governorate/city codes into Arabic labels.
 * ⚠️ IMPORTANT: This function should ONLY be called inside mapper functions
 * (mapListingToCard, mapEquipmentToCard, etc.) — NEVER inside Card components.
 * Card components should read the pre-translated `item.governorate` field directly.
 */
export const formatLocation = (item: any): string => {
  if (item.governorateRef) {
    const govName = item.governorateRef.nameAr || item.governorateRef.name || '';
    const wilName = item.wilayaRef ? (item.wilayaRef.nameAr || item.wilayaRef.name || '') : '';
    return govName && wilName && govName !== wilName ? `${govName}، ${wilName}` : govName || wilName;
  }
  const legacy = formatOmanLocation(item.governorate, item.region || item.city);
  // A wilaya with no governorate relation still names the place; show it when the legacy text is empty.
  return legacy || (item.wilayaRef ? item.wilayaRef.nameAr || item.wilayaRef.name || '' : '');
}

/** A number from the server row, or undefined when it is missing or not a number. */
function finiteNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

/** A rental period price from the server row, kept only when it is above zero. */
function positiveAmount(value: unknown): number | undefined {
  const amount = parsePriceAmount(value)
  return amount > 0 ? amount : undefined
}

// ── Listings (cars + general) ────────────────────────────────────────────────
export function mapListingToCard(item: any): UnifiedCardItem {
  const hasExplicitRentalPeriod =
    item.dealType !== 'RENTAL' ||
    parsePriceAmount(item.dailyPrice) > 0 ||
    parsePriceAmount(item.monthlyPrice) > 0
  const { price, priceText, priceLabel } = toCardPriceFields(
    formatListingPrice({
      dealType: item.dealType,
      price: item.price,
      dailyPrice: item.dailyPrice,
      monthlyPrice: item.monthlyPrice,
      budgetMin: item.budgetMin,
      budgetMax: item.budgetMax,
      currency: item.currency,
    }),
    item.dealType === 'WANTED',
    hasExplicitRentalPeriod,
  )

  return {
    id: item.id,
    title: item.title ?? '',
    price, priceText, priceLabel,
    dailyPrice: positiveAmount(item.dailyPrice),
    monthlyPrice: positiveAmount(item.monthlyPrice),
    isPriceNegotiable: Boolean(item.isPriceNegotiable ?? item.raw?.isPriceNegotiable),
    currency: item.currency ?? 'ر.ع',
    governorate: formatLocation(item),
    images: extractCardImages(item),
    imageCount: extractImageCount(item),
    condition: item.condition?.toUpperCase(),
    dealType: item.dealType,
    withDriver: item.withDriver === true,
    isPremium: item.isPremium ?? false,
    ...resolveSellerFields(item),
    // Specs and status the card shows; the card never reads them from `raw`.
    make: item.make,
    model: item.model,
    year: item.year,
    mileage: item.mileage,
    transmission: item.transmission,
    status: item.status,
    contactEntityType: 'LISTING',
    category: item.category ?? 'cars',
    whatsappEnabled: item.whatsappEnabled === true,
    createdAt: item.createdAt,
    raw: item,
  }
}

// ── Services ─────────────────────────────────────────────────────────────────
export function mapServiceToCard(item: any): UnifiedCardItem {
  const price = parsePriceAmount(item.pricePerHour ?? item.price ?? item.priceFrom)
  const priceTo = parsePriceAmount(item.priceTo)
  return {
    id: item.id,
    title: item.serviceName ?? item.title ?? '',
    price: price > 0 ? price : undefined,
    priceTo: priceTo > 0 ? priceTo : undefined,
    priceText: price <= 0 ? PRICE_ON_REQUEST : undefined,
    currency: item.currency ?? 'ر.ع',
    // Service details the card shows; the card never reads them from `raw`.
    providerName: item.providerName || undefined,
    providerType: item.providerType || undefined,
    serviceType: item.serviceType || undefined,
    isHomeService: item.isHomeService === true,
    workingHoursOpen: item.workingHoursOpen || undefined,
    workingHoursClose: item.workingHoursClose || undefined,
    workingDays: workingDaysList(item.workingDays),
    governorate: formatLocation(item),
    images: extractCardImages(item),
    imageCount: extractImageCount(item),
    ...resolveSellerFields(item),
    contactEntityType: 'CAR_SERVICE',
    category: 'services',
    whatsappEnabled: item.whatsappEnabled === true,
    createdAt: item.createdAt,
    raw: item,
  }
}

/** The service's working days as the server sent them; undefined when it sent none. */
function workingDaysList(days: unknown): string[] | undefined {
  if (!Array.isArray(days)) return undefined
  const list = days.filter((d): d is string => typeof d === 'string' && d.trim() !== '')
  return list.length > 0 ? list : undefined
}

function compatibleModelsText(models: unknown): string {
  if (typeof models === 'string') return models
  return Array.isArray(models) ? models.join('، ') : ''
}

// ── Parts ────────────────────────────────────────────────────────────────────
export function mapPartToCard(item: any): UnifiedCardItem {
  if (!item || typeof item !== 'object') {
    return {
      id: '',
      title: 'قطعة غيار',
      category: 'parts',
      images: [],
    } as UnifiedCardItem;
  }
  const price = parsePriceAmount(item.price)
  const conditionCode = String(item.condition || '').toUpperCase()

  return {
    id: item.id,
    title: item.partName || item.title || (item.brand ? `قطعة ${item.brand}` : 'قطعة غيار'),
    price: price > 0 ? price : undefined,
    priceText: price <= 0 ? PRICE_ON_REQUEST : undefined,
    isPriceNegotiable: Boolean(item.isPriceNegotiable ?? item.raw?.isPriceNegotiable),
    currency: item.currency ?? 'ر.ع',
    governorate: formatLocation(item),
    images: extractCardImages(item),
    imageCount: extractImageCount(item),
    isPremium: item.isPremium ?? false,
    ...resolveSellerFields(item),
    contactEntityType: 'SPARE_PART',
    condition: conditionCode || undefined,
    // Part details the card shows; the card never reads them from `raw`.
    partCategory: item.partCategory || item.category,
    isOriginal: item.isOriginal,
    partNumber: item.partNumber,
    compatibleMakes: Array.isArray(item.compatibleMakes)
      ? item.compatibleMakes
      : item.brand
        ? [item.brand]
        : undefined,
    compatibleModelsText: compatibleModelsText(item.compatibleModels),
    yearFrom: item.yearFrom,
    yearTo: item.yearTo,
    hasWarranty: item.hasWarranty,
    warrantyDuration: item.warrantyDuration,
    compatibleVehicleTypes: item.compatibleVehicleTypes,
    status: item.status,
    category: 'parts',
    dealType: item.dealType,
    whatsappEnabled: item.whatsappEnabled === true,
    createdAt: item.createdAt,
    raw: item,
  }
}

// ── Buses ────────────────────────────────────────────────────────────────────
export function mapBusToCard(item: any): UnifiedCardItem {
  const { price, priceText, priceLabel } = toCardPriceFields(
    formatListingPrice({
      dealType: item.dealType,
      price: item.price,
      dailyPrice: item.dailyPrice,
      monthlyPrice: item.monthlyPrice,
      currency: item.currency,
    }),
    false,
  )

  return {
    id: item.id,
    title: item.title ?? item.model ?? item.make ?? 'حافلة',
    price,
    priceText,
    priceLabel,
    dailyPrice: positiveAmount(item.dailyPrice),
    monthlyPrice: positiveAmount(item.monthlyPrice),
    isPriceNegotiable: Boolean(item.isPriceNegotiable ?? item.raw?.isPriceNegotiable),
    currency: item.currency ?? 'ر.ع',
    governorate: formatLocation(item),
    images: extractCardImages(item),
    imageCount: extractImageCount(item),
    dealType: item.dealType,
    hasContract: Boolean(item.hasContract),
    withDriver: item.withDriver === true,
    ...resolveSellerFields(item),
    // Specs and status the card shows; the card never reads them from `raw`.
    make: item.make,
    model: item.model || undefined,
    year: item.year,
    mileage: item.mileage,
    capacity: item.capacity,
    busType: item.busType,
    condition: item.condition,
    transmission: item.transmission,
    status: item.status,
    contactEntityType: 'BUS_LISTING',
    category: 'buses',
    whatsappEnabled: item.whatsappEnabled === true,
    createdAt: item.createdAt,
    raw: item,
  }
}

// ── Equipment ────────────────────────────────────────────────────────────────
export function mapEquipmentToCard(item: any): UnifiedCardItem {
  const rawPrice = parsePriceAmount(item.price)
  const dailyPrice = parsePriceAmount(item.dailyPrice)
  const monthlyPrice = parsePriceAmount(item.monthlyPrice)
  const hasExplicitRentalPeriod =
    item.dealType !== 'RENTAL' ||
    parsePriceAmount(item.dailyPrice) > 0 ||
    parsePriceAmount(item.monthlyPrice) > 0
  const { price, priceText, priceLabel } = toCardPriceFields(
    formatListingPrice({
      dealType: item.dealType,
      price: item.price,
      dailyPrice: item.dailyPrice,
      monthlyPrice: item.monthlyPrice,
      budgetMin: item.budgetMin,
      budgetMax: item.budgetMax,
      currency: item.currency,
    }),
    item.dealType === 'WANTED',
    hasExplicitRentalPeriod,
  )

  return {
    id: item.id,
    title: (() => {
      if (item.title) return item.title
      const { getEquipmentTypeLabel } = require('./equipment-mappers')
      const typeLabel = getEquipmentTypeLabel(item.equipmentType || item.details?.equipmentType)
      const parts = [typeLabel, item.make || item.details?.make, item.model || item.details?.model, item.year || item.details?.year].filter(Boolean)
      return parts.length > 0 ? parts.join(' ') : 'إعلان معدة'
    })(),
    price,
    priceText,
    priceLabel,
    dailyPrice: positiveAmount(item.dailyPrice),
    monthlyPrice: positiveAmount(item.monthlyPrice),
    isPriceNegotiable: Boolean(item.isPriceNegotiable ?? item.raw?.isPriceNegotiable),
    currency: item.currency ?? 'ر.ع',
    governorate: formatLocation(item),
    images: extractCardImages(item),
    imageCount: extractImageCount(item),
    isPremium: item.isPremium ?? false,
    ...resolveSellerFields(item),
    // Specs and status the card shows; the card never reads them from `raw`.
    make: item.make,
    model: item.model,
    year: item.year,
    hoursUsed: item.hoursUsed,
    equipmentType: item.equipmentType || item.details?.equipmentType || undefined,
    status: item.status,
    contactEntityType: 'EQUIPMENT_LISTING',
    condition: item.condition,
    category: 'equipment',
    dealType: item.dealType,
    // Equipment names the flag `withOperator`; the cards read `withDriver`.
    withDriver: item.withOperator === true,
    whatsappEnabled: item.whatsappEnabled === true,
    createdAt: item.createdAt,
    raw: item,
  }
}

// ── Operators ────────────────────────────────────────────────────────────────
/** A rate as the price formatter takes it: a number, a numeric string, or nothing. */
function rateInput(value: unknown): number | string | undefined {
  return typeof value === 'number' || typeof value === 'string' ? value : undefined
}

/** The row's time as an ISO string; search hits send epoch milliseconds. */
function isoTime(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  return typeof value === 'number' && Number.isFinite(value) ? new Date(value).toISOString() : undefined
}

export function mapOperatorToCard(item: OperatorCardSource): UnifiedCardItem {
  const { price, priceText, priceLabel } = toCardPriceFields(
    formatListingPrice({
      dailyRate: rateInput(item.dailyRate),
      hourlyRate: rateInput(item.hourlyRate),
      currency: typeof item.currency === 'string' ? item.currency : undefined,
      isOperator: true,
    }),
    false,
  )

  return {
    id: item.id,
    title: typeof item.title === 'string' ? item.title : '',
    price,
    priceText,
    priceLabel,
    isPriceNegotiable: Boolean(item.isPriceNegotiable ?? readObjectField(item.raw, 'isPriceNegotiable')),
    currency: typeof item.currency === 'string' ? item.currency : 'ر.ع',
    governorate: formatLocation(item),
    images: extractImages(item.images),
    isPremium: item.isPremium === true,
    ...resolveSellerFields(item),
    contactEntityType: 'OPERATOR_LISTING',
    category: 'operators',
    entityKind: 'OPERATOR',
    // Same rule the operator card used before it read only this item: the flag, or a legacy
    // `whatsapp` number on the row. The API's sanitize interceptor strips that number today.
    whatsappEnabled: Boolean(item.whatsappEnabled) || Boolean(item.whatsapp),
    isFavorite: item.isFavorite === true,
    operatorType: typeof item.operatorType === 'string' && item.operatorType ? item.operatorType : undefined,
    experienceYears: positiveAmount(item.experienceYears),
    equipmentTypes: Array.isArray(item.equipmentTypes)
      ? item.equipmentTypes.filter((t: unknown): t is string => typeof t === 'string')
      : undefined,
    certificationCount: Array.isArray(item.certifications) ? item.certifications.length : undefined,
    profileImageUrl: typeof item.profileImageUrl === 'string' && item.profileImageUrl ? item.profileImageUrl : undefined,
    isOnline: (item.isOnline ?? readObjectField(item.user, 'isOnline')) === true,
    isAvailableForWork: typeof item.isAvailableForWork === 'boolean' ? item.isAvailableForWork : undefined,
    averageRating: finiteNumber(item.averageRating),
    reviewCount: finiteNumber(item.reviewCount),
    createdAt: isoTime(item.createdAt),
    raw: item,
  }
}

