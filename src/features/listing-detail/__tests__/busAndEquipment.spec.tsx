import React from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { busesApi } from '../../../api/buses'
import { equipmentApi } from '../../../api/equipment'
import { favoritesApi } from '../../../api/favorites'
import { reviewsApi } from '../../../api/reviews'
import { useAuthStore } from '../../../store/authStore'
import { useToastStore } from '../../../store/toastStore'
import { BusDetailPage } from '../pages/BusDetailPage'
import { EquipmentDetailPage } from '../pages/EquipmentDetailPage'
import type { BusDetailApi } from '../../../types/busDetailApi.types'
import type { EquipmentDetailApi } from '../../../types/equipmentDetailApi.types'

const mockPush = jest.fn()
jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useRouter: () => ({ push: mockPush, back: jest.fn(), canGoBack: () => true }),
  router: { push: jest.fn() },
}))
jest.mock('../../../api/buses', () => ({ busesApi: { getById: jest.fn(), getSimilar: jest.fn(), getAll: jest.fn() } }))
jest.mock('../../../api/equipment', () => ({ equipmentApi: { getById: jest.fn(), getSimilar: jest.fn(), getAll: jest.fn() } }))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(), add: jest.fn(), getAll: jest.fn() } }))
jest.mock('../../../api/reviews', () => ({ reviewsApi: { getSummary: jest.fn() } }))

const answer = (data: unknown) => Promise.resolve({ data }) as never
const SELLER = { id: 'seller-1', username: 'fleet', displayName: 'مؤسسة النقل', createdAt: '2022-01-01T00:00:00.000Z' }

const BUS: BusDetailApi = {
  id: 'bus-1',
  title: 'هيونداي كاونتي 2020 مع عقد نقل مدرسي',
  slug: 'county',
  description: 'الحافلة تعمل في نقل طلاب مدرسة.',
  dealType: 'SALE',
  hasContract: true,
  contractType: 'SCHOOL',
  contractClient: 'مدرسة بركاء الخاصة',
  contractMonthly: 600,
  contractDuration: 24,
  contractExpiry: '2027-12-20T00:00:00.000Z',
  busType: 'COASTER',
  make: 'Hyundai',
  model: 'County',
  year: 2020,
  capacity: 29,
  mileage: 121000,
  features: ['ac', 'wifi'],
  price: 16800,
  currency: 'OMR',
  isPriceNegotiable: false,
  withDriver: true,
  whatsappEnabled: true,
  hiddenByOwnerStatus: false,
  isPremium: false,
  status: 'ACTIVE',
  userId: SELLER.id,
  user: SELLER,
  images: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  version: 1,
  viewCount: 402,
}

const EQUIPMENT: EquipmentDetailApi = {
  id: 'eq-1',
  title: 'مطلوب حفار 20 طنًا لمشروع طريق',
  slug: 'wanted-excavator',
  description: 'مطلوب حفار بحالة جيدة.',
  equipmentType: 'EXCAVATOR',
  dealType: 'WANTED',
  currency: 'OMR',
  budgetMin: 1400,
  budgetMax: 1800,
  quantity: 2,
  startDate: '2027-01-10T00:00:00.000Z',
  endDate: '2027-03-10T00:00:00.000Z',
  siteDetails: 'طريق قرب ثمريت',
  features: [],
  status: 'ACTIVE',
  userId: SELLER.id,
  user: SELLER,
  images: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  version: 1,
  viewCount: 58,
}

function signIn(id: string | null, phone: string | null = '+96890000000') {
  useAuthStore.setState({ user: id ? ({ id, phone } as never) : null, isLoggedIn: id !== null })
}

function open(page: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  return render(<QueryClientProvider client={client}>{page}</QueryClientProvider>)
}

function openBus(overrides: Partial<BusDetailApi> = {}) {
  jest.mocked(busesApi.getById).mockImplementation(() => answer({ ...BUS, ...overrides }))
  return open(<BusDetailPage id="bus-1" />)
}

function openEquipment(overrides: Partial<EquipmentDetailApi> = {}) {
  jest.mocked(equipmentApi.getById).mockImplementation(() => answer({ ...EQUIPMENT, ...overrides }))
  return open(<EquipmentDetailPage id="eq-1" />)
}

beforeEach(() => {
  jest.clearAllMocks()
  signIn('buyer-1')
  jest.mocked(busesApi.getSimilar).mockImplementation(() => answer([]))
  jest.mocked(equipmentApi.getSimilar).mockImplementation(() => answer([]))
  jest.mocked(favoritesApi.ids).mockImplementation(() => answer([]))
  jest.mocked(reviewsApi.getSummary).mockImplementation(() => answer({ averageRating: 4.6, reviewCount: 41 }))
})

describe('the page of a bus', () => {
  it('shows a member the working contract: what is left of it and what it brings in', async () => {
    await openBus()
    const contract = within(await screen.findByTestId('detail-contract'))
    expect(contract.getByText('مدرسة بركاء الخاصة')).toBeTruthy()
    expect(contract.getByText('سارٍ')).toBeTruthy()
    expect(contract.getByText('الدخل المتبقي في العقد')).toBeTruthy()
    expect(contract.getByLabelText('الدخل الشهري: 600 ر.ع')).toBeTruthy()
    expect(contract.getByLabelText('استرداد السعر: 28 شهراً')).toBeTruthy()
    expect(contract.getByText('ينتهي في ديسمبر 2027')).toBeTruthy()
    expect(contract.getByText(/^مضى /)).toBeTruthy()
    expect(contract.getByText('المدة الكاملة 24 شهراً')).toBeTruthy()
  })

  it('shows a guest that there is a contract and none of its numbers, and takes them to sign in', async () => {
    signIn(null)
    await openBus()
    expect(await screen.findByTestId('detail-contract-locked')).toBeTruthy()
    expect(screen.queryByText('مدرسة بركاء الخاصة')).toBeNull()
    expect(screen.queryByText(/600/)).toBeNull()
    await fireEvent.press(screen.getByTestId('btn-contract-sign-in'))
    expect(mockPush).toHaveBeenCalledWith('/(auth)/login?redirect=%2Fbuses%2Fbus-1')
  })

  it('says each thing once: the deal in the tags, the features apart from the specs', async () => {
    await openBus()
    const specs = within(await screen.findByTestId('detail-specs'))
    expect(specs.queryByLabelText(/نوع الإعلان/)).toBeNull()
    expect(specs.getByLabelText('سعة الركاب: 29 راكب')).toBeTruthy()
    expect(within(screen.getByTestId('detail-summary')).getByText('بيع مع عقد تشغيل')).toBeTruthy()
    expect(within(screen.getByTestId('detail-features')).getByText('تكييف مركزي')).toBeTruthy()
    expect(within(screen.getByTestId('detail-facts')).getByLabelText('المقاعد: 29')).toBeTruthy()
    expect(screen.queryByTestId('detail-rental')).toBeNull()
  })

  it('prices a rented bus by the day and month and says whether a driver comes', async () => {
    await openBus({ dealType: 'RENTAL', hasContract: false, dailyPrice: 45, monthlyPrice: 900 })
    const rental = within(await screen.findByTestId('detail-rental'))
    expect(rental.getByLabelText('يومي: 45 ر.ع')).toBeTruthy()
    expect(rental.getByLabelText('شهري: 900 ر.ع')).toBeTruthy()
    expect(rental.getByLabelText('السائق: مع سائق')).toBeTruthy()
    expect(within(screen.getByTestId('detail-specs')).queryByLabelText(/^سائق/)).toBeNull()
    expect(screen.queryByTestId('detail-contract')).toBeNull()
  })

  it('covers a sold bus and tells the owner its state with no way to change it from the strip', async () => {
    signIn(SELLER.id)
    await openBus({ status: 'SOLD' })
    expect(await screen.findByTestId('detail-closed-overlay')).toBeTruthy()
    expect(within(screen.getByTestId('detail-owner-strip')).getByText('مباع')).toBeTruthy()
    expect(screen.queryByTestId('btn-strip-manage')).toBeNull()
  })

  it('lets the owner of a live bus change its state from the strip, by the same sheet as the bar', async () => {
    signIn(SELLER.id)
    const sheet = jest.spyOn(useToastStore.getState(), 'showActionSheet')
    await openBus()
    await fireEvent.press(await screen.findByTestId('btn-strip-manage'))
    await fireEvent.press(screen.getByTestId('btn-owner-manage-status'))
    expect(sheet).toHaveBeenCalledTimes(2)
    expect(sheet.mock.calls[0][0]).toMatchObject({ title: 'إدارة حالة الإعلان' })
    await fireEvent.press(screen.getByTestId('btn-owner-edit'))
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/buses/edit/[id]', params: { id: 'bus-1' } })
  })

  it('gives the owner of a hidden bus support in place of its states', async () => {
    signIn(SELLER.id)
    await openBus({ hiddenByModeration: true, moderationReason: 'صور مخالفة' } as Partial<BusDetailApi>)
    expect(await screen.findByText('السبب: صور مخالفة. لا يظهر لأي مستخدم آخر.')).toBeTruthy()
    expect(screen.getByTestId('btn-owner-support')).toBeTruthy()
    expect(screen.queryByTestId('btn-owner-manage-status')).toBeNull()
    expect(screen.queryByTestId('btn-strip-manage')).toBeNull()
  })

  it('offers other buses where the asked one is gone', async () => {
    jest.mocked(busesApi.getById).mockImplementation(() =>
      Promise.reject(Object.assign(new Error('gone'), { isAxiosError: true, response: { status: 404, data: {} } })) as never,
    )
    jest.mocked(busesApi.getAll).mockImplementation(() => answer({ items: [{ id: 'bus-9', title: 'حافلة أخرى' }] }))
    await open(<BusDetailPage id="bus-1" />)
    expect(await screen.findByTestId('detail-suggestions')).toBeTruthy()
    expect(screen.getByText('تصفح الحافلات')).toBeTruthy()
    await fireEvent.press(screen.getByTestId('detail-browse'))
    expect(mockPush).toHaveBeenCalledWith('/buses/browse')
  })
})

describe('the page of equipment', () => {
  it('shows a request with its budget, dates and site, and no photo to wait for', async () => {
    await openEquipment()
    expect(await screen.findByTestId('detail-request-hero')).toBeTruthy()
    expect(within(screen.getByTestId('detail-summary')).getByLabelText('من 1,400 إلى 1,800 ر.ع')).toBeTruthy()
    const wanted = within(screen.getByTestId('detail-wanted'))
    expect(wanted.getByLabelText('الكمية: 2 عدد')).toBeTruthy()
    expect(wanted.getByLabelText('تاريخ البدء: 2027/01/10')).toBeTruthy()
    expect(wanted.getByLabelText('تفاصيل الموقع: طريق قرب ثمريت')).toBeTruthy()
    expect(screen.queryByTestId('detail-rental')).toBeNull()
  })

  it('names whether an operator comes with a rented machine, and its delivery', async () => {
    await openEquipment({ dealType: 'RENTAL', dailyPrice: 75, withOperator: true, deliveryAvailable: true, hoursUsed: 6150, make: 'KOMATSU' })
    const rental = within(await screen.findByTestId('detail-rental'))
    expect(rental.getByText('مع مشغّل')).toBeTruthy()
    expect(rental.getByLabelText('يومي: 75 ر.ع')).toBeTruthy()
    expect(rental.getByLabelText('التوصيل لموقع العمل: متاح')).toBeTruthy()
    expect(within(screen.getByTestId('detail-facts')).getByLabelText('الساعات: 6,150')).toBeTruthy()
    expect(screen.queryByTestId('detail-wanted')).toBeNull()
  })

  it('asks an owner without a phone for one before editing', async () => {
    signIn(SELLER.id, null)
    const prompt = jest.spyOn(useToastStore.getState(), 'confirm')
    await openEquipment()
    await fireEvent.press(await screen.findByTestId('btn-owner-edit'))
    expect(prompt).toHaveBeenCalledWith(expect.objectContaining({ title: 'إضافة رقم الهاتف مطلوبة' }))
    expect(mockPush).not.toHaveBeenCalled()
  })
})

describe('a request that was met', () => {
  it('reads as closed, not as sold, over the top and in the notice', async () => {
    signIn('visitor-1')
    await openEquipment({ status: 'SOLD' })
    const overlay = within(await screen.findByTestId('detail-closed-overlay'))
    expect(overlay.getByText('تم إغلاق الإعلان')).toBeTruthy()
    expect(screen.getByText('تم إغلاق الطلب من قِبل المعلن. يمكنك تصفح إعلانات مشابهة بالأسفل.')).toBeTruthy()
    expect(screen.queryByText('تم البيع', { exact: false })).toBeNull()
  })

  it('reads «مغلق» in its owner’s strip', async () => {
    signIn(SELLER.id)
    await openEquipment({ status: 'SOLD' })
    const strip = within(await screen.findByTestId('detail-owner-strip'))
    expect(strip.getByText('مغلق')).toBeTruthy()
  })
})

describe('an ad deleted after it was read', () => {
  it('gives way to «غير متاح» when the page is read again', async () => {
    signIn('visitor-1')
    await openBus()
    await screen.findByTestId('detail-summary')
    jest.mocked(busesApi.getById).mockImplementation(() =>
      Promise.reject(Object.assign(new Error('gone'), { isAxiosError: true, response: { status: 404 } })) as never,
    )
    await act(async () => {
      await screen.getByTestId('detail-scroll').props.refreshControl.props.onRefresh()
    })
    expect(await screen.findByTestId('detail-state-notFound')).toBeTruthy()
    expect(screen.queryByTestId('detail-summary')).toBeNull()
  })
})
