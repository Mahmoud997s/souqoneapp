import React from 'react'
import { router } from 'expo-router'
import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { chooseFrom, myListing } from '../__tests__/helpers/myListings'
import { makeAuthUser } from '../__tests__/helpers/typedFixtures'
import { equipmentApi } from '../api/equipment'
import { useAuthStore } from '../store/authStore'
import { toastService } from '../store/toastStore'
import type { MyListingItem } from '../types/my-listings.types'
import { useMyListingOwnerActions } from './useMyListingOwnerActions'

jest.mock('expo-router', () => require('../__tests__/helpers/mockExpoRouter').createExpoRouterMock({ router: { push: jest.fn() } }))
jest.mock('../api/equipment', () => ({
  equipmentApi: {
    deleteOperator: jest.fn(),
    cancelOperatorDeletionRequest: jest.fn(),
    setOperatorAvailability: jest.fn(),
    remove: jest.fn(),
  },
}))
jest.mock('../store/toastStore', () => ({
  toastService: { showActionSheet: jest.fn(), confirm: jest.fn(), show: jest.fn() },
}))

const row = { id: 'op-5', title: 'مشغل حفار', isAvailableForWork: true }
const waiting = { id: 'req-1', status: 'PENDING', createdAt: new Date().toISOString() }

describe('my listings: what the owner does with an operator', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    jest.clearAllMocks()
    queryClient = new QueryClient()
    queryClient.setQueryData(['my-operators'], [row])
    useAuthStore.setState({ user: makeAuthUser({ id: 'u-1', phone: '+96890000000' }), isLoggedIn: true })
  })
  afterEach(() => queryClient.clear())

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  async function actions() {
    const { result } = await renderHook(() => useMyListingOwnerActions(async () => undefined), { wrapper })
    return result.current
  }

  async function choose(item: MyListingItem, words: string) {
    const { openMenu } = await actions()
    openMenu(item)
    await act(async () => chooseFrom(jest.mocked(toastService.showActionSheet).mock.calls[0][0], words))
  }

  async function confirm() {
    await act(async () => {
      await jest.mocked(toastService.confirm).mock.calls[0][0].onConfirm()
    })
  }

  it('asks the admins to delete them and keeps the card', async () => {
    await choose(myListing('operators', row), 'طلب حذف')
    expect(jest.mocked(toastService.confirm).mock.calls[0][0].title).toBe('طلب حذف إعلان المشغل')
    expect(equipmentApi.deleteOperator).not.toHaveBeenCalled()

    await confirm()
    expect(equipmentApi.deleteOperator).toHaveBeenCalledWith('op-5')
    expect(equipmentApi.remove).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(['my-operators'])).toEqual([row])
    expect(toastService.show).toHaveBeenCalledWith({ kind: 'success', title: 'تم إرسال طلب الحذف' })
  })

  it('takes the request back, after asking', async () => {
    await choose(myListing('operators', { ...row, pendingDeletionRequest: waiting }), 'إلغاء طلب الحذف')
    // "إلغاء" would read as "yes, cancel the request".
    expect(jest.mocked(toastService.confirm).mock.calls[0][0].cancelLabel).toBe('تراجع')

    await confirm()
    expect(equipmentApi.cancelOperatorDeletionRequest).toHaveBeenCalledWith('req-1')
    expect(toastService.show).toHaveBeenCalledWith({ kind: 'success', title: 'تم إلغاء طلب الحذف' })
  })

  it("says the server's reason when it refuses", async () => {
    jest.mocked(equipmentApi.cancelOperatorDeletionRequest).mockRejectedValueOnce({
      response: { status: 400, data: { message: 'انتهت مهلة إلغاء طلب الحذف (24 ساعة)، الطلب قيد مراجعة الإدارة الآن' } },
    })
    await choose(myListing('operators', { ...row, pendingDeletionRequest: waiting }), 'إلغاء طلب الحذف')
    await confirm()
    expect(toastService.show).toHaveBeenCalledWith({
      kind: 'error',
      title: 'انتهت مهلة إلغاء طلب الحذف (24 ساعة)، والطلب قيد مراجعة الإدارة الآن.',
    })
  })

  it('switches them off at once, without asking', async () => {
    await choose(myListing('operators', row), 'غير متاح حالياً')
    expect(toastService.confirm).not.toHaveBeenCalled()
    expect(equipmentApi.setOperatorAvailability).toHaveBeenCalledWith('op-5', false)
  })

  it('opens the edit form, or asks for the phone the form needs', async () => {
    const { edit } = await actions()
    edit(myListing('operators', row))
    expect(router.push).toHaveBeenCalledTimes(1)

    useAuthStore.setState({ user: makeAuthUser({ id: 'u-1', phone: '' }) })
    edit(myListing('operators', row))
    expect(router.push).toHaveBeenCalledTimes(1)
    expect(jest.mocked(toastService.confirm).mock.calls[0][0].confirmLabel).toBe('أضف رقمك')
  })
})
