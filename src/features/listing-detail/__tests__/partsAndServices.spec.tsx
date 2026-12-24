import React from 'react'
import { Linking } from 'react-native'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { carsApi } from '../../../api/cars'
import { favoritesApi } from '../../../api/favorites'
import { partsApi } from '../../../api/parts'
import { reviewsApi } from '../../../api/reviews'
import { servicesApi } from '../../../api/services'
import { useAuthStore } from '../../../store/authStore'
import { usePartWizardStore } from '../../../store/partWizardStore'
import { useToastStore } from '../../../store/toastStore'
import { PartDetailPage } from '../pages/PartDetailPage'
import { ServiceDetailPage } from '../pages/ServiceDetailPage'
import type { Part } from '../../../types/listing.types'
import type { ServiceDetailResponse } from '../../../types/serviceDetailResponse.types'

const mockPush = jest.fn()
jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useRouter: () => ({ push: mockPush, back: jest.fn(), canGoBack: () => true }),
  router: { push: jest.fn() },
}))
jest.mock('../../../api/parts', () => ({ partsApi: { getById: jest.fn(), getSimilar: jest.fn(), getAll: jest.fn() } }))
jest.mock('../../../api/services', () => ({ servicesApi: { getById: jest.fn(), getSimilar: jest.fn(), getAll: jest.fn() } }))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(), add: jest.fn(), getAll: jest.fn() } }))
jest.mock('../../../api/reviews', () => ({ reviewsApi: { getSummary: jest.fn() } }))
jest.mock('../../../api/cars', () => ({ carsApi: { getBrands: jest.fn() } }))

const answer = (data: unknown) => Promise.resolve({ data }) as never
const gone = () =>
  Promise.reject(Object.assign(new Error('gone'), { isAxiosError: true, response: { status: 404, data: {} } })) as never
const SELLER = { id: 'seller-1', username: 'workshop', displayName: 'ورشة الميزان', createdAt: '2022-01-01T00:00:00.000Z' }

const PART = {
  id: 'part-1',
  title: 'طقم فرامل أمامي للاندكروزر',
  description: 'طقم كامل جديد في الكرتون.',
  partCategory: 'BRAKES',
  condition: 'NEW',
  partNumber: '43512-60180',
  isOriginal: true,
  compatibleVehicleTypes: ['CAR'],
  compatibleMakes: ['toyota', 'lexus'],
  compatibleModels: ['Land Cruiser', 'Prado', 'Hilux', 'Fortuner', 'LX570', 'GX460', 'FJ'],
  yearFrom: 2016,
  yearTo: 2021,
  dealType: 'SALE',
  price: 68,
  currency: 'OMR',
  status: 'ACTIVE',
  sellerId: SELLER.id,
  seller: SELLER,
  images: [],
  createdAt: new Date().toISOString(),
  version: 1,
  viewCount: 74,
} as unknown as Part

const SERVICE: ServiceDetailResponse = {
  id: 'srv-1',
  title: 'صيانة ميكانيكا وفحص كمبيوتر',
  description: 'ورشة متخصصة في السيارات اليابانية.',
  serviceType: 'MAINTENANCE',
  providerType: 'WORKSHOP',
  providerName: 'كراج الميزان',
  specializations: ['فحص كمبيوتر', 'تكييف'],
  priceFrom: 8,
  priceTo: 35,
  currency: 'OMR',
  isHomeService: true,
  workingDays: ['SAT', 'SUN', 'MON'],
  workingHoursOpen: '08:00',
  workingHoursClose: '20:00',
  address: 'شارع ٨، المعبيلة',
  website: 'almizan-garage.om',
  governorateRef: { id: 1, nameAr: 'مسقط', nameEn: 'Muscat', isActive: true },
  status: 'ACTIVE',
  userId: SELLER.id,
  user: SELLER,
  images: [],
  createdAt: new Date().toISOString(),
  viewCount: 612,
} as ServiceDetailResponse

function signIn(id: string | null, phone: string | null = '+96890000000') {
  useAuthStore.setState({ user: id ? ({ id, phone } as never) : null, isLoggedIn: id !== null })
}

function open(page: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  return render(<QueryClientProvider client={client}>{page}</QueryClientProvider>)
}

function openPart(overrides: object = {}) {
  jest.mocked(partsApi.getById).mockImplementation(() => answer({ ...PART, ...overrides }))
  return open(<PartDetailPage id="part-1" />)
}

function openService(overrides: Partial<ServiceDetailResponse> = {}) {
  jest.mocked(servicesApi.getById).mockImplementation(() => answer({ ...SERVICE, ...overrides }))
  return open(<ServiceDetailPage id="srv-1" />)
}

beforeEach(() => {
  jest.clearAllMocks()
  signIn('buyer-1')
  useToastStore.setState({ current: null, activeDecision: null })
  jest.mocked(carsApi.getBrands).mockImplementation(() => Promise.resolve([]) as never)
  jest.mocked(partsApi.getSimilar).mockImplementation(() => answer([]))
  jest.mocked(servicesApi.getSimilar).mockImplementation(() => answer([]))
  jest.mocked(favoritesApi.ids).mockImplementation(() => answer([]))
  jest.mocked(reviewsApi.getSummary).mockImplementation(() => answer({ averageRating: 4.6, reviewCount: 41 }))
})

describe('the page of a spare part', () => {
  it('says what the part is, and which cars it fits as chips', async () => {
    await openPart()
    const facts = within(await screen.findByTestId('detail-facts'))
    expect(facts.getByLabelText('النوع: أصلي وكالة')).toBeTruthy()
    expect(facts.getByLabelText('المركبة: سيارات')).toBeTruthy()
    const specs = within(screen.getByTestId('detail-specs'))
    expect(specs.getByText('مواصفات القطعة')).toBeTruthy()
    expect(specs.getByLabelText('رقم القطعة: 43512-60180')).toBeTruthy()
    const fits = within(screen.getByTestId('detail-features'))
    expect(fits.getByText('التوافق')).toBeTruthy()
    expect(fits.getByText('تويوتا')).toBeTruthy()
    // Eight at first: the two makes and six models.
    expect(fits.queryByText('FJ')).toBeNull()
    await fireEvent.press(fits.getByTestId('btn-toggle-features'))
    expect(fits.getByText('FJ')).toBeTruthy()
    expect(screen.queryByTestId('detail-schedule')).toBeNull()
    expect(await screen.findByTestId('detail-rating')).toBeTruthy()
    expect(screen.getByTestId('detail-seller')).toBeTruthy()
  })

  it('writes «تواصل للسعر» and no number for a part with no price', async () => {
    await openPart({ price: 0 })
    expect((await screen.findByTestId('detail-price')).props.children).toBe('تواصل للسعر')
    expect(screen.queryByText('السعر المطلوب')).toBeNull()
  })

  it('turns the tips around on a request: the reader is the one selling', async () => {
    await openPart({ dealType: 'WANTED' })
    expect(await screen.findByTestId('detail-request-hero')).toBeTruthy()
    expect(within(screen.getByTestId('detail-safety')).getByText('نصائح لسلامتك عند البيع')).toBeTruthy()
  })

  it('opens the part wizard filled with the ad when its owner edits it', async () => {
    signIn(SELLER.id)
    await openPart()
    await fireEvent.press(await screen.findByTestId('btn-owner-edit'))
    expect(mockPush).toHaveBeenCalledWith('/parts/new')
    expect(usePartWizardStore.getState()).toMatchObject({ formData: { editListingId: 'part-1', partNumber: '43512-60180' } })
  })

  it('offers other parts where the asked one is gone', async () => {
    jest.mocked(partsApi.getById).mockImplementation(gone)
    jest.mocked(partsApi.getAll).mockImplementation(() => answer({ items: [{ id: 'part-9', title: 'قطعة أخرى' }] }))
    await open(<PartDetailPage id="part-1" />)
    expect(within(await screen.findByTestId('detail-suggestions')).getByText('قطعة أخرى', { includeHiddenElements: true })).toBeTruthy()
    expect(screen.getByText('تصفح قطع الغيار')).toBeTruthy()
  })
})

describe('the page of a service', () => {
  it('prices a range and says what the service is and who gives it', async () => {
    await openService()
    const summary = within(await screen.findByTestId('detail-summary'))
    expect(summary.getByLabelText('من 8 إلى 35 ر.ع')).toBeTruthy()
    expect(summary.getByText(/^35/)).toBeTruthy()
    expect(summary.getByText('نطاق السعر')).toBeTruthy()
    expect(summary.getByText('خدمة متنقلة')).toBeTruthy()
    const specs = within(screen.getByTestId('detail-specs'))
    expect(specs.getByText('تفاصيل الخدمة')).toBeTruthy()
    expect(specs.getByLabelText('مقدّم الخدمة: كراج الميزان')).toBeTruthy()
    expect(within(screen.getByTestId('detail-features')).getByText('فحص كمبيوتر')).toBeTruthy()
    expect(within(screen.getByTestId('detail-location')).getByText(/شارع 8، المعبيلة$/)).toBeTruthy()
    expect(screen.queryByTestId('detail-facts')).toBeNull()
  })

  it('says a mobile provider is mobile once', async () => {
    await openService({ providerType: 'MOBILE' })
    expect(await screen.findByText('خدمة متنقلة')).toBeTruthy()
    expect(within(screen.getByTestId('detail-specs')).queryByLabelText(/^نوع المقدّم/)).toBeNull()
  })

  it('counts its views once, for its owner too', async () => {
    signIn(SELLER.id)
    await openService()
    expect(await screen.findAllByText('612 مشاهدة')).toHaveLength(1)
    expect(screen.getAllByText(/مشاهدة/)).toHaveLength(1)
  })

  it('lists the week with its hours and days off', async () => {
    await openService()
    const week = within(await screen.findByTestId('detail-schedule'))
    expect(week.getByLabelText('السبت: 08:00 ص – 08:00 م')).toBeTruthy()
    expect(week.getByLabelText('الجمعة: مغلق')).toBeTruthy()
    expect(week.getByText(/^(مفتوح|مغلق) الآن$/)).toBeTruthy()
    expect(week.getByText('حسب توقيت سلطنة عُمان')).toBeTruthy()
  })

  it('has no hours card and no site card when the provider gave neither', async () => {
    await openService({ workingDays: [], workingHoursOpen: null, workingHoursClose: null, website: null })
    expect(await screen.findByTestId('detail-summary')).toBeTruthy()
    expect(screen.queryByTestId('detail-schedule')).toBeNull()
    expect(screen.queryByTestId('detail-website')).toBeNull()
  })

  it('opens the provider’s site, and says so when it cannot', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('no browser'))
    await openService()
    await fireEvent.press(await screen.findByTestId('btn-detail-website'))
    expect(openURL).toHaveBeenCalledWith('https://almizan-garage.om')
    expect(useToastStore.getState().current).toBeNull()
    await fireEvent.press(screen.getByTestId('btn-detail-website'))
    await waitFor(() => expect(useToastStore.getState().current?.title).toBe('تعذر فتح الرابط'))
  })

  it('asks an owner with no phone on the profile or the ad for one before editing', async () => {
    signIn(SELLER.id, null)
    await openService()
    await fireEvent.press(await screen.findByTestId('btn-owner-edit'))
    expect(useToastStore.getState().activeDecision?.title).toBe('إضافة رقم الهاتف مطلوبة')
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('lets an owner edit when the ad carries its own phone', async () => {
    signIn(SELLER.id, null)
    await openService({ contactPhone: '91234567' })
    await fireEvent.press(await screen.findByTestId('btn-owner-edit'))
    expect(useToastStore.getState().activeDecision).toBeNull()
    expect(mockPush).toHaveBeenCalledWith('/services/new')
  })
})
