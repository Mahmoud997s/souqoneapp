import React from 'react'
import { router } from 'expo-router'
import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { chooseFrom, myListing } from '../__tests__/helpers/myListings'
import { axiosOk, makeAuthUser } from '../__tests__/helpers/typedFixtures'
import { busesApi } from '../api/buses'
import { equipmentApi } from '../api/equipment'
import { listingsApi } from '../api/listings'
import { partsApi } from '../api/parts'
import { servicesApi } from '../api/services'
import { useAuthStore } from '../store/authStore'
import { useCarWizardStore } from '../store/carWizardStore'
import { toastService } from '../store/toastStore'
import type { Listing } from '../types/listing.types'
import type { MyListingItem } from '../types/my-listings.types'
import { useMyListingOwnerActions } from './useMyListingOwnerActions'

jest.mock('expo-router', () => require('../__tests__/helpers/mockExpoRouter').createExpoRouterMock({ router: { push: jest.fn() } }))
jest.mock('../api/listings', () => ({ listingsApi: { updateStatus: jest.fn(), getById: jest.fn() } }))
jest.mock('../api/buses', () => ({ busesApi: { update: jest.fn() } }))
jest.mock('../api/equipment', () => ({ equipmentApi: { update: jest.fn() } }))
jest.mock('../api/parts', () => ({ partsApi: { archive: jest.fn(), restore: jest.fn(), markSold: jest.fn() } }))
jest.mock('../api/services', () => ({ servicesApi: { archive: jest.fn(), restore: jest.fn() } }))
jest.mock('../store/toastStore', () => ({
  toastService: { showActionSheet: jest.fn(), confirm: jest.fn(), show: jest.fn() },
}))

const refresh = jest.fn(async () => undefined)
const queryClient = new QueryClient()
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
)

const menu = () => jest.mocked(toastService.showActionSheet).mock.calls[0][0]
const question = (index = 0) => jest.mocked(toastService.confirm).mock.calls[index][0]
const refusal = (status: number, data: object = {}) => ({ response: { status, data } })

async function openMenu(item: MyListingItem) {
  const { result } = await renderHook(() => useMyListingOwnerActions(refresh), { wrapper })
  result.current.openMenu(item)
  return result
}

async function chooseAndConfirm(item: MyListingItem, words: string) {
  const result = await openMenu(item)
  chooseFrom(menu(), words)
  await act(async () => {
    await question().onConfirm()
  })
  return result
}

beforeEach(() => {
  jest.clearAllMocks()
  queryClient.clear()
  useAuthStore.setState({ user: makeAuthUser({ id: 'u-1', phone: '+96890000000' }), isLoggedIn: true })
})

describe('my listings: the menu of a card', () => {
  it('names the listing and its status, and ends with a red delete', async () => {
    await openMenu(myListing('cars', { title: 'تويوتا كامري' }))
    expect(menu()).toMatchObject({
      title: 'تويوتا كامري',
      subtitle: 'الحالة: نشط',
      options: [
        { text: 'تعليم كمباع', style: 'default' },
        { text: 'أرشفة', style: 'default' },
        { text: 'حذف', style: 'destructive' },
      ],
    })
  })

  it('says the listing is hidden while the account waits to be deleted', async () => {
    useAuthStore.setState({ user: makeAuthUser({ id: 'u-1', deletionScheduledAt: '2026-12-27T00:00:00.000Z' }) })
    await openMenu(myListing('cars'))
    expect(menu().subtitle).toBe('الحالة: مخفي مؤقتًا')
  })

  it('asks before it changes anything', async () => {
    await openMenu(myListing('cars'))
    chooseFrom(menu(), 'تعليم كمباع')
    expect(toastService.confirm).toHaveBeenCalledTimes(1)
    expect(listingsApi.updateStatus).not.toHaveBeenCalled()
  })
})

describe('my listings: changing the status', () => {
  const rental = { dealType: 'RENTAL' }

  it.each([
    ['أرشفة', myListing('cars', { version: 7 }), listingsApi.updateStatus, ['mine', 'archive', 7]],
    ['إعادة إتاحة للإيجار', myListing('buses', { ...rental, status: 'RENTED', version: 7 }), busesApi.update, ['mine', { version: 7, status: 'ACTIVE' }]],
    ['تعليم كمؤجر', myListing('equipment', { ...rental, version: 7 }), equipmentApi.update, ['mine', { version: 7, status: 'RENTED' }]],
    ['تعليم كمباع', myListing('parts', { version: 7 }), partsApi.markSold, ['mine', 7]],
    ['إيقاف البحث', myListing('parts', { dealType: 'WANTED', version: 7 }), partsApi.archive, ['mine', 7]],
    ['إعادة نشر', myListing('services', { status: 'ARCHIVED', version: 7 }), servicesApi.restore, ['mine', 7]],
  ])('«%s» sends the version it was shown and reloads the lists', async (words, item, endpoint, sent) => {
    await chooseAndConfirm(item, words)
    expect(endpoint).toHaveBeenCalledWith(...sent)
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(toastService.show).toHaveBeenCalledWith(expect.objectContaining({ kind: 'success' }))
  })

  it('sends a change once and keeps the card busy until the server answers', async () => {
    let answer: () => void = () => undefined
    jest.mocked(listingsApi.updateStatus).mockReturnValueOnce(
      new Promise((resolve) => {
        answer = () => resolve(axiosOk(undefined))
      }),
    )
    const item = myListing('cars')
    const result = await openMenu(item)
    chooseFrom(menu(), 'أرشفة')
    await act(async () => {
      void question().onConfirm()
      void question().onConfirm()
    })
    expect(listingsApi.updateStatus).toHaveBeenCalledTimes(1)
    expect(result.current.isBusy(item)).toBe(true)
    expect(result.current.isBusy(myListing('cars', { id: 'another' }))).toBe(false)

    await act(async () => answer())
    expect(result.current.isBusy(item)).toBe(false)
  })

  it('reloads a row without a version instead of sending a guessed one', async () => {
    await openMenu(myListing('parts', { version: undefined }))
    chooseFrom(menu(), 'تعليم كمباع')
    expect(toastService.show).toHaveBeenCalledWith({ kind: 'error', title: 'تعذّر تنفيذ الإجراء. حاول مرة أخرى.' })
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(toastService.confirm).not.toHaveBeenCalled()
  })

  it.each([
    ['ARCHIVED', 'استعادة'],
    ['DRAFT', 'نشر'],
  ])('asks for a phone before a %s bus is shown to buyers', async (status, words) => {
    useAuthStore.setState({ user: makeAuthUser({ id: 'u-1', phone: '' }) })
    await openMenu(myListing('buses', { status }))
    chooseFrom(menu(), words)
    expect(question().confirmLabel).toBe('أضف رقمك')
    expect(busesApi.update).not.toHaveBeenCalled()
  })

  it.each([
    ['the listing changed on another phone', refusal(409), 'تم تعديل الإعلان من جهاز آخر، يرجى التحديث والمحاولة مجدداً', 1],
    ['the status cannot move there', refusal(400, { code: 'INVALID_STATUS_TRANSITION' }), 'لا يمكن تغيير حالة الإعلان من حالته الحالية إلى الحالة المطلوبة.', 0],
    ['another field is missing, whatever the text says', refusal(400, { message: 'أضف صورة واحدة على الأقل', fieldErrors: [{ field: 'title', code: 'REQUIRED' }] }), 'تعذّر تنفيذ الإجراء. حاول مرة أخرى.', 0],
    ['today’s publishing limit is reached', refusal(429, { code: 'PUBLISH_RATE_LIMIT_DAILY_REACHED', window: 'DAILY', limit: 5 }), 'وصلت للحد اليومي لنشر الإعلانات (5 إعلانات في اليوم)، جرّب غداً.', 0],
  ])('when %s, says so and never says it worked', async (_case, rejection, title, reloads) => {
    jest.mocked(busesApi.update).mockRejectedValueOnce(rejection)
    await chooseAndConfirm(myListing('buses', { status: 'ARCHIVED' }), 'استعادة')
    expect(jest.mocked(toastService.show).mock.calls).toEqual([[{ kind: 'error', title }]])
    expect(refresh).toHaveBeenCalledTimes(reloads)
  })
})

describe('my listings: a listing that needs a photo first', () => {
  const noPhotos = refusal(400, { fieldErrors: [{ field: 'images', code: 'REQUIRED' }] })

  async function openThePhotosStep(item: MyListingItem) {
    await chooseAndConfirm(item, 'استعادة')
    expect(question(1)).toMatchObject({ message: 'أضف صورة واحدة على الأقل قبل نشر الإعلان', confirmLabel: 'تعديل الإعلان' })
    await act(async () => {
      await question(1).onConfirm()
    })
  }

  it('opens the bus form on its photos', async () => {
    jest.mocked(busesApi.update).mockRejectedValueOnce(noPhotos)
    await openThePhotosStep(myListing('buses', { status: 'ARCHIVED' }))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/buses/edit/[id]', params: { id: 'mine', step: 'images' } })
  })

  it('opens the equipment form on its photos', async () => {
    jest.mocked(equipmentApi.update).mockRejectedValueOnce(noPhotos)
    await openThePhotosStep(myListing('equipment', { status: 'ARCHIVED' }))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/equipment/edit/[id]', params: { id: 'mine', step: 'images' } })
  })

  it('loads the car, then opens its form on its photos', async () => {
    useCarWizardStore.getState().resetForm()
    const car: Listing = {
      id: 'mine',
      title: 'سيارة للبيع بحالة جيدة',
      description: 'وصف السيارة الكامل هنا',
      price: 5000,
      currency: 'OMR',
      dealType: 'SALE',
      condition: 'USED',
      governorate: 'مسقط',
      city: 'السيب',
      isPremium: false,
      views: 0,
      user: { id: 'u-1', username: 'owner' },
      images: [],
      createdAt: '2026-12-01T00:00:00.000Z',
    }
    jest.mocked(listingsApi.getById).mockResolvedValueOnce(axiosOk(car))
    jest.mocked(listingsApi.updateStatus).mockRejectedValueOnce(noPhotos)
    await openThePhotosStep(myListing('cars', { status: 'ARCHIVED' }))

    expect(router.push).toHaveBeenCalledWith('/cars/new')
    const { formData, currentStep } = useCarWizardStore.getState()
    expect(formData).toMatchObject({ editMode: true, editListingId: 'mine' })
    expect(currentStep).toBe(2)
  })
})
