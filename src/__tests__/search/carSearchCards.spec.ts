/** Car hits as production sends them, all the way to what the card says. */
import { getCardModel } from '../../components/cards/model/cardModel'
import { searchCards } from '../../utils/search/searchCards'

type Row = Record<string, unknown>

// Live production response, GET /api/v1/search?entityType=listings&page=1&limit=2 (2026-12-11).
// Kept as returned, except the long descriptions are cut; cards do not show the description.
const PROD_PORSCHE: Row = {
  id: 'cmxca6w33000mnq30va7hsmwf', title: 'Porsche 911 Classic – Stunning Custom Green Edition |',
  description: 'فرصة لعشاق التميز والسيارات الكلاسيكية!', make: 'Porsche', model: '911',
  slug: 'porsche-911-1990-porsche-911-classic-stunning-custom-green-edition-mxca6w1e', year: 1990, price: 12000,
  currency: 'OMR', mileage: 0, fuelType: 'PETROL', transmission: 'MANUAL', condition: 'NEW', dealType: 'SALE',
  governorateId: 1, wilayaId: 6, isPremium: false, status: 'ACTIVE', viewCount: 0,
  imageUrl: 'https://res.cloudinary.com/souqone/image/upload/v1796588115/carone/listings/qeutv5f7xhe22o4ykdoi.jpg',
  createdAt: 1796588138991, dailyPrice: null, monthlyPrice: null, isPriceNegotiable: true, withDriver: false,
  governorateRef: { id: 1, nameAr: 'مسقط' }, wilayaRef: { id: 6, nameAr: 'قريات' },
  images: [{ url: 'https://res.cloudinary.com/souqone/image/upload/v1796588115/carone/listings/qeutv5f7xhe22o4ykdoi.jpg' }],
  _count: { images: 13 }, seller: { isVerified: true },
  _formatted: { title: 'Porsche 911 Classic – Stunning Custom Green Edition |', description: 'فرصة لعشاق التميز والسيارات الكلاسيكية!' },
  isOwn: false, _entityType: 'listings',
}

// More live hits from GET /api/v1/search?entityType=listings&page=1&limit=20 (2026-12-11, 14 of 14 shown).
// These are the rental, wanted and no-image cases in production. Descriptions cut as above.
const prodHit = (overrides: Row): Row => ({
  isPremium: false, status: 'ACTIVE', currency: 'OMR', fuelType: 'PETROL', transmission: 'AUTOMATIC',
  dailyPrice: null, monthlyPrice: null, withDriver: false, isOwn: false, _entityType: 'listings',
  ...overrides,
})
const cloud = (file: string) => `https://res.cloudinary.com/souqone/image/upload/${file}`
const PROD_CAMRY_2022_NO_IMAGES = prodHit({
  id: 'cmp9cmqh30004lm0pwzvt4q90', title: 'تويوتا كامري 2022 فل مواصفات', description: 'كامري XSE فل أوبشن موديل 2022',
  make: 'Toyota', model: 'Camry', slug: 'toyota-camry-2022-2022-mp9cmqf0', year: 2022, price: 5000, mileage: 70000,
  condition: 'LIKE_NEW', dealType: 'SALE', governorateId: 6, wilayaId: 37, viewCount: 5, imageUrl: null,
  createdAt: 1778996580159, isPriceNegotiable: true,
  governorateRef: { id: 6, nameAr: 'شمال الباطنة' }, wilayaRef: { id: 37, nameAr: 'الخابورة' },
  images: [], _count: { images: 0 }, seller: { isVerified: false },
})
const PROD_CAMRY_RENTAL = prodHit({
  id: 'cmonem4cu000hps01difi2vi9', title: 'تويوتا كامري نظيف بحالة الوكالة 2025', description: 'كامري 2025 للإيجار',
  make: 'Toyota', model: 'Camry', slug: 'toyota-camry-2025-2025-monem4ct', year: 2025, price: 0, mileage: 70000,
  condition: 'USED', dealType: 'RENTAL', governorateId: 6, wilayaId: 37, viewCount: 39,
  imageUrl: cloud('v1791558862/carone/listings/qfjcjhchudecwyuiyonh.webp'), createdAt: 1777669654927,
  dailyPrice: 15, monthlyPrice: 300, isPriceNegotiable: false, withDriver: false,
  governorateRef: { id: 6, nameAr: 'شمال الباطنة' }, wilayaRef: { id: 37, nameAr: 'الخابورة' },
  images: [{ url: cloud('v1791558862/carone/listings/qfjcjhchudecwyuiyonh.webp') }], _count: { images: 4 },
  seller: { isVerified: false },
})
const PROD_SEAT_RENTAL_WITH_DRIVER = prodHit({
  id: 'cmod6qpyg001ooi019chtrxwh', title: 'Seat Leon 2025- For Rent', description: 'سيارة سيات ليون كوبرا للايجار',
  make: 'Seat', model: 'Leon', slug: 'seat-various-2026-seat-leon-2025-for-rent-mod6qpwc', year: 2026, price: 0,
  mileage: 12000, transmission: 'MANUAL', condition: 'USED', dealType: 'RENTAL', governorateId: 1, wilayaId: 1,
  viewCount: 3, imageUrl: cloud('v1791558838/carone/listings/hagf8uwig8xgpagnqmjj.jpg'), createdAt: 1777051770782,
  dailyPrice: 50, monthlyPrice: 1200, isPriceNegotiable: false, withDriver: true,
  governorateRef: { id: 1, nameAr: 'مسقط' }, wilayaRef: { id: 1, nameAr: 'مسقط' },
  images: [{ url: cloud('v1791558838/carone/listings/hagf8uwig8xgpagnqmjj.jpg') }], _count: { images: 9 },
  seller: { isVerified: true },
})
const PROD_OPEL_WANTED = prodHit({
  id: 'cmod93kk40000kb01ymvvx1vh', title: 'مطوب اوبل استرا', description: 'مطلوب سيارة أوبل أسترا بحالة جيدة',
  make: 'Opel', model: 'Astra', slug: 'opel-astra-2023-mod93ki1', year: 2023, price: 20000, mileage: 120000,
  condition: 'USED', dealType: 'WANTED', governorateId: 1, wilayaId: 3, viewCount: 4,
  imageUrl: cloud('v1791558840/carone/listings/nsz9zei3skylql19bre2.jpg'), createdAt: 1777055729546,
  isPriceNegotiable: false, governorateRef: { id: 1, nameAr: 'مسقط' }, wilayaRef: { id: 3, nameAr: 'بوشر' },
  images: [{ url: cloud('v1791558840/carone/listings/nsz9zei3skylql19bre2.jpg') }], _count: { images: 9 },
  seller: { isVerified: true },
})

function modelOf(hit: Row) {
  const [card] = searchCards([hit])
  const { priceLabel, mark, specs } = getCardModel(card)
  return { priceLabel, mark, specs: specs.map(({ label }) => label) }
}

describe('a car found by the search', () => {
  it.each([
    ['a sale', PROD_CAMRY_2022_NO_IMAGES, { priceLabel: '5,000 ر.ع', mark: 'شبه جديد', specs: ['2022', '70 ألف كم', 'أوتوماتيك'] }],
    ['a sale with no mileage shows the fuel', PROD_PORSCHE, { priceLabel: '12,000 ر.ع', mark: 'جديد', specs: ['1990', 'عادي', 'بترول'] }],
    ['a rental', PROD_CAMRY_RENTAL, { priceLabel: '15 ر.ع / يوم', mark: 'إيجار', specs: ['2025', '70 ألف كم', 'أوتوماتيك'] }],
    ['a rental with its driver', PROD_SEAT_RENTAL_WITH_DRIVER, { priceLabel: '50 ر.ع / يوم', mark: 'إيجار', specs: ['2026', '12 ألف كم', 'مع سائق'] }],
    ['a wanted ad', PROD_OPEL_WANTED, { priceLabel: '20,000 ر.ع', mark: 'مطلوب', specs: ['2023', '120 ألف كم', 'أوتوماتيك'] }],
  ])('%s', (_case, hit, said) => {
    expect(modelOf(hit)).toEqual(said)
  })

  it('keeps its photo, the number of its photos and its place', () => {
    const [card] = searchCards([PROD_PORSCHE])
    expect(card).toMatchObject({ images: [PROD_PORSCHE.imageUrl], imageCount: 13, governorate: 'مسقط، قريات' })
  })

  it('names no seller, because the search answer has none', () => {
    const [card] = searchCards([PROD_PORSCHE])
    expect(card.sellerName).toBeUndefined()
  })
})
