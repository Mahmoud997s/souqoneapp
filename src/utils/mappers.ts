import { UnifiedCardItem } from '../types/unified-card.types'
import { GOVERNORATE_OPTIONS, FilterOption } from '../constants/filters'
import { POST_GOVERNORATES, POST_CITIES_BY_GOVERNORATE, OMAN_LOCATIONS } from '../constants/locations'
import { PART_CATEGORY_LABELS, PART_CONDITION_LABELS } from '../constants/parts'
import { TRANSMISSION_LABELS } from '../constants/cars'
import { PRICE_ON_REQUEST, formatNumberWestern, formatPriceAmount, parsePriceAmount } from './numberFormat'

export function translateEnum(value: string | undefined | null, options: FilterOption[]): string {
  if (!value) return '';
  const opt = options.find(o => o.value.toUpperCase() === value.toUpperCase());
  return opt ? opt.labelAr : value;
}



function formatBudget(min: unknown, max: unknown): string {
  const minN = parsePriceAmount(min)
  const maxN = parsePriceAmount(max)
  if (minN > 0 && maxN > 0) return `${formatNumberWestern(minN)} - ${formatPriceAmount(maxN)}`
  if (minN > 0) return `من ${formatPriceAmount(minN)}`
  if (maxN > 0) return `حتى ${formatPriceAmount(maxN)}`
  return PRICE_ON_REQUEST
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
): Pick<UnifiedCardItem, 'sellerId' | 'sellerName' | 'sellerAvatarUrl' | 'isVerified'> {
  const seller = item?.seller ?? item?.user
  const text = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)
  return {
    sellerId: text(seller?.id),
    sellerName: text(seller?.displayName) ?? text(seller?.username),
    sellerAvatarUrl: text(seller?.avatarUrl),
    // `item.isVerified` (listing-level) is kept as a fallback: buses and services used to
    // read it from `raw` before the owner object, so dropping it would lose that case.
    isVerified: seller?.isVerified ?? item?.isVerified ?? false,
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
  return formatOmanLocation(item.governorate, item.region || item.city);
}

export function formatSpec(value: any, prefix: string): string {
  if (!value) return '';
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    if (parsed && typeof parsed === 'object') {
      const v = parsed.value ?? '';
      const u = parsed.unit ?? '';
      return `${prefix}: ${v} ${u}`.trim();
    }
  } catch (e) {
    // not json
  }
  return `${prefix}: ${value}`;
}

// ── Listings (cars + general) ────────────────────────────────────────────────
export function mapListingToCard(item: any): UnifiedCardItem {
  const rawPrice  = parsePriceAmount(item.price)
  const dailyPrice = parsePriceAmount(item.dailyPrice)
  const monthlyPrice = parsePriceAmount(item.monthlyPrice)
  const isRental  = item.listingType === 'RENTAL'

  let price: number | undefined
  let priceText: string | undefined
  let priceLabel: string | undefined

  if (isRental && rawPrice === 0 && dailyPrice > 0) {
    price = dailyPrice; priceLabel = 'يوم'
  } else if (isRental && rawPrice === 0 && monthlyPrice > 0) {
    price = monthlyPrice; priceLabel = 'شهر'
  } else if (rawPrice > 0) {
    price = rawPrice
  } else {
    priceText = PRICE_ON_REQUEST
  }

  const details: { icon: string; value: string }[] = []
  if (item.year) details.push({ icon: 'calendar-outline', value: String(item.year) })
  if (item.make && item.model) details.push({ icon: 'car-outline', value: `${item.make} ${item.model}` })
  else if (item.make) details.push({ icon: 'car-outline', value: item.make })
  if (item.mileage && item.mileage > 0)
    details.push({ icon: 'speedometer-outline', value: `${Number(item.mileage).toLocaleString('en-US')} كم` })
  if (item.transmission)
    details.push({ icon: 'settings-outline', value: TRANSMISSION_LABELS[item.transmission?.toUpperCase()] ?? item.transmission })

  return {
    id: item.id,
    title: item.title ?? '',
    price, priceText, priceLabel,
    isPriceNegotiable: Boolean(item.isPriceNegotiable ?? item.raw?.isPriceNegotiable),
    currency: item.currency ?? 'ر.ع',
    governorate: formatLocation(item),
    images: extractImages(item.images),
    imageCount: extractImageCount(item),
    condition: item.condition?.toUpperCase(),
    listingType: (item.listingType || item.type)?.toUpperCase(),
    withDriver: item.withDriver === true,
    isPremium: item.isPremium ?? false,
    ...resolveSellerFields(item),
    contactEntityType: 'LISTING',
    category: item.category ?? 'cars',
    details: details.length > 0 ? details : undefined,
    whatsappEnabled: item.whatsappEnabled === true,
    createdAt: item.createdAt,
    raw: item,
  }
}

// ── Services ─────────────────────────────────────────────────────────────────
export function mapServiceToCard(item: any): UnifiedCardItem {
  const price = parsePriceAmount(item.pricePerHour ?? item.price ?? item.priceFrom)
  const details: { icon: string; value: string }[] = []
  if (item.serviceType)
    details.push({ icon: 'build-outline', value: item.serviceType })

  return {
    id: item.id,
    title: item.serviceName ?? item.title ?? '',
    price: price > 0 ? price : undefined,
    priceLabel: price > 0 ? 'ساعة' : undefined,
    priceText: price <= 0 ? PRICE_ON_REQUEST : undefined,
    currency: 'ر.ع',
    governorate: formatLocation(item),
    images: extractImages(item.images),
    imageCount: extractImageCount(item),
    ...resolveSellerFields(item),
    contactEntityType: 'CAR_SERVICE',
    category: 'services',
    details: details.length > 0 ? details : undefined,
    whatsappEnabled: item.whatsappEnabled === true,
    createdAt: item.createdAt,
    raw: item,
  }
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
  const details: { icon: string; value: string }[] = []

  const rawCat = item.partCategory || item.category
  if (rawCat && PART_CATEGORY_LABELS[rawCat]) {
    details.push({ icon: 'grid-outline', value: PART_CATEGORY_LABELS[rawCat] })
  }

  if (item.partNumber) {
    details.push({ icon: 'barcode-outline', value: item.partNumber })
  }

  if (Array.isArray(item.compatibleMakes) && item.compatibleMakes.length > 0) {
    const makesStr = item.compatibleMakes.filter((m: string) => m !== 'all').join('، ')
    if (makesStr) {
      details.push({ icon: 'car-outline', value: makesStr })
    } else if (item.compatibleMakes.includes('all')) {
      details.push({ icon: 'car-outline', value: 'متوافق مع الجميع' })
    }
  } else if (item.brand) {
    details.push({ icon: 'car-outline', value: item.brand })
  }

  if (item.compatibleModels) {
    const modelsStr = Array.isArray(item.compatibleModels)
      ? item.compatibleModels.join('، ')
      : String(item.compatibleModels)
    if (modelsStr) {
      details.push({ icon: 'car-sport-outline', value: modelsStr })
    }
  }

  if (item.yearFrom && item.yearTo) {
    details.push({ icon: 'calendar-outline', value: `${item.yearFrom} - ${item.yearTo}` })
  } else if (item.yearFrom) {
    details.push({ icon: 'calendar-outline', value: `من ${item.yearFrom}` })
  } else if (item.yearTo) {
    details.push({ icon: 'calendar-outline', value: `حتى ${item.yearTo}` })
  }

  const rawCond = String(item.condition || '').toUpperCase()
  const conditionLabel = PART_CONDITION_LABELS[rawCond] || item.condition

  return {
    id: item.id,
    title: item.partName ?? item.title ?? (item.brand ? `قطعة ${item.brand}` : 'قطعة غيار'),
    price: price > 0 ? price : undefined,
    priceText: price <= 0 ? PRICE_ON_REQUEST : undefined,
    isPriceNegotiable: Boolean(item.isPriceNegotiable ?? item.raw?.isPriceNegotiable),
    currency: item.currency ?? 'ر.ع',
    governorate: formatLocation(item),
    images: extractImages(item.images),
    imageCount: extractImageCount(item),
    isPremium: item.isPremium ?? false,
    ...resolveSellerFields(item),
    contactEntityType: 'SPARE_PART',
    condition: conditionLabel,
    category: 'parts',
    listingType: (item.listingType || item.type)?.toUpperCase(),
    details: details.length > 0 ? details : undefined,
    whatsappEnabled: item.whatsappEnabled === true,
    createdAt: item.createdAt,
    raw: item,
  }
}

// ── Buses ────────────────────────────────────────────────────────────────────
export function mapBusToCard(item: any): UnifiedCardItem {
  const isRent = item.busListingType === 'BUS_RENT'
  const isContract = item.busListingType === 'BUS_SALE_WITH_CONTRACT'
  
  let price = parsePriceAmount(item.price)
  let priceText: string | undefined
  let priceLabel: string | undefined

  if (isRent) {
    if (parsePriceAmount(item.dailyPrice) > 0) {
      price = parsePriceAmount(item.dailyPrice)
      priceLabel = 'يوم'
    } else if (parsePriceAmount(item.monthlyPrice) > 0) {
      price = parsePriceAmount(item.monthlyPrice)
      priceLabel = 'شهر'
    }
  }

  const details: { icon: string; value: string }[] = []
  
  if (isRent) {
    details.push({ icon: 'time-outline', value: 'تأجير' })
  } else if (!isContract) {
    details.push({ icon: 'pricetag-outline', value: 'للبيع' })
  }
  
  if (item.busType) {
    const types: Record<string, string> = {
      'MINI_BUS': 'ميني باص', 'MEDIUM_BUS': 'حافلة متوسطة', 'LARGE_BUS': 'حافلة كبيرة',
      'COASTER': 'كوستر', 'SCHOOL_BUS': 'حافلة مدرسية',
    }
    details.push({ icon: 'list-outline', value: types[item.busType] || item.busType })
  }
  
  if (item.capacity)
    details.push({ icon: 'people-outline', value: `${item.capacity} راكب` })
  
  if (item.year)
    details.push({ icon: 'calendar-outline', value: String(item.year) })
    
  if (item.mileage)
    details.push({ icon: 'speedometer-outline', value: `${(Number(item.mileage)/1000).toFixed(0)}k كم` })
  else if (item.make)
    details.push({ icon: 'bus-outline', value: item.make })
    
  if (isContract) {
    details.push({ icon: 'document-text-outline', value: 'عقد تشغيل' })
  }

  return {
    id: item.id,
    title: item.title ?? item.model ?? item.make ?? 'حافلة',
    price: price > 0 ? price : undefined,
    priceText: price <= 0 ? PRICE_ON_REQUEST : priceText,
    priceLabel,
    isPriceNegotiable: Boolean(item.isPriceNegotiable ?? item.raw?.isPriceNegotiable),
    currency: item.currency ?? 'ر.ع',
    governorate: formatLocation(item),
    images: extractImages(item.images),
    imageCount: extractImageCount(item),
    listingType: (item.busListingType || item.listingType || item.type)?.toUpperCase(),
    withDriver: item.withDriver === true,
    ...resolveSellerFields(item),
    contactEntityType: 'BUS_LISTING',
    category: 'buses',
    details: details.length > 0 ? details : undefined,
    whatsappEnabled: item.whatsappEnabled === true,
    createdAt: item.createdAt,
    raw: item,
  }
}

// ── Equipment ────────────────────────────────────────────────────────────────
export function mapEquipmentToCard(item: any): UnifiedCardItem {
  const rawPrice = parsePriceAmount(item.price)
  const dailyPrice = parsePriceAmount(item.dailyPrice)
  const isRental = item.listingType === 'EQUIPMENT_RENT' || item.listingType === 'RENTAL'
  const isWanted = item.listingType === 'EQUIPMENT_WANTED' || item.listingType === 'WANTED'

  let price: number | undefined
  let priceText: string | undefined
  let priceLabel: string | undefined

  if (isWanted) {
    priceText = formatBudget(item.budgetMin, item.budgetMax)
    if (priceText !== PRICE_ON_REQUEST) {
      price = parsePriceAmount(item.budgetMax ?? item.budgetMin)
    }
  } else if (isRental && rawPrice === 0 && dailyPrice > 0) {
    price = dailyPrice
    priceLabel = 'يوم'
  } else if (rawPrice > 0) {
    price = rawPrice
  } else {
    priceText = PRICE_ON_REQUEST
  }

  const details: { icon: string; value: string }[] = []
  
  if (item.equipmentType) {
    const { getEquipmentTypeLabel } = require('./equipment-mappers')
    details.push({ icon: 'hardware-chip-outline', value: getEquipmentTypeLabel(item.equipmentType) })
  }
  
  if (item.make && item.model)
    details.push({ icon: 'car-sport-outline', value: `${item.make} ${item.model}` })
  else if (item.make)
    details.push({ icon: 'car-sport-outline', value: item.make })

  if (item.year)
    details.push({ icon: 'calendar-outline', value: String(item.year) })
    
  if (item.hoursUsed && item.hoursUsed > 0)
    details.push({ icon: 'time-outline', value: `${item.hoursUsed.toLocaleString('en-US')} ساعة` })

  if (item.capacity)
    details.push({ icon: 'cube-outline', value: formatSpec(item.capacity, 'السعة') })
    
  if (item.power)
    details.push({ icon: 'flash-outline', value: formatSpec(item.power, 'القوة') })
    
  if (item.weight)
    details.push({ icon: 'barbell-outline', value: formatSpec(item.weight, 'الوزن') })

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
    isPriceNegotiable: Boolean(item.isPriceNegotiable ?? item.raw?.isPriceNegotiable),
    currency: item.currency ?? 'ر.ع',
    governorate: formatLocation(item),
    images: extractImages(item.images),
    imageCount: extractImageCount(item),
    isPremium: item.isPremium ?? false,
    ...resolveSellerFields(item),
    contactEntityType: 'EQUIPMENT_LISTING',
    condition: item.condition ? require('./equipment-mappers').getEquipmentConditionLabel(item.condition) : undefined,
    category: 'equipment',
    listingType: (item.listingType || item.type)?.toUpperCase(),
    // Equipment names the flag `withOperator`; the cards read `withDriver`.
    withDriver: item.withOperator === true,
    details: details.length > 0 ? details : undefined,
    whatsappEnabled: item.whatsappEnabled === true,
    createdAt: item.createdAt,
    raw: item,
  }
}

// ── Operators ────────────────────────────────────────────────────────────────
export function mapOperatorToCard(item: any): UnifiedCardItem {
  const dailyRate = parsePriceAmount(item.dailyRate)
  const hourlyRate = parsePriceAmount(item.hourlyRate)

  let price: number | undefined
  let priceText: string | undefined
  let priceLabel: string | undefined

  if (dailyRate > 0) {
    price = dailyRate
    priceLabel = 'يوم'
  } else if (hourlyRate > 0) {
    price = hourlyRate
    priceLabel = 'ساعة'
  } else {
    priceText = PRICE_ON_REQUEST
  }

  const details: { icon: string; value: string }[] = []
  
  if (item.operatorType) {
    const { getOperatorTypeLabel } = require('./equipment-mappers')
    details.push({ icon: 'person-outline', value: getOperatorTypeLabel(item.operatorType) })
  }
  
  if (item.experienceYears && item.experienceYears > 0)
    details.push({ icon: 'star-outline', value: `${item.experienceYears} سنة خبرة` })

  return {
    id: item.id,
    title: item.title ?? '',
    price,
    priceText,
    priceLabel,
    isPriceNegotiable: Boolean(item.isPriceNegotiable ?? item.raw?.isPriceNegotiable),
    currency: item.currency ?? 'ر.ع',
    governorate: formatLocation(item),
    images: extractImages(item.images),
    isPremium: item.isPremium ?? false,
    ...resolveSellerFields(item),
    contactEntityType: 'OPERATOR_LISTING',
    category: 'operators',
    listingType: 'OPERATOR',
    details: details.length > 0 ? details : undefined,
    whatsappEnabled: item.whatsappEnabled === true,
    createdAt: item.createdAt,
    raw: item,
  }
}

