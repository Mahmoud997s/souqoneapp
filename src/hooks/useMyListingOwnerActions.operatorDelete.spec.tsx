import React from 'react'
import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useMyListingOwnerActions } from './useMyListingOwnerActions'
import { equipmentApi } from '../api/equipment'
import { toastService } from '../store/toastStore'
import type { MyListingItem } from '../types/my-listings.types'

jest.mock('../api/equipment', () => ({
  equipmentApi: { deleteOperator: jest.fn(), cancelOperatorDeletionRequest: jest.fn(), remove: jest.fn() },
}))
jest.mock('../store/toastStore', () => ({
  toastService: { confirm: jest.fn(), show: jest.fn() },
}))

const operator: MyListingItem = {
  id: 'op-5',
  entityType: 'operator',
  normalizedStatus: 'active',
  rawStatus: 'ACTIVE',
  title: 'مشغل',
  updatedAt: '2026-12-22T00:00:00.000Z',
  raw: { id: 'op-5', isAvailableForWork: true },
}

describe('my listings: deleting an operator asks the admins (TASK 4b)', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    jest.clearAllMocks()
    queryClient = new QueryClient()
    queryClient.setQueryData(['my-operators'], [{ id: 'op-5' }])
  })
  afterEach(() => queryClient.clear())

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  it('sends a deletion request and keeps the card, with the operator wording', async () => {
    const { result } = await renderHook(() => useMyListingOwnerActions(), { wrapper })
    result.current.handleDelete(operator)

    const confirm = jest.mocked(toastService.confirm).mock.calls[0][0]
    expect(confirm.title).toBe('طلب حذف إعلان المشغل')
    await act(async () => {
      await confirm.onConfirm?.()
    })

    expect(equipmentApi.deleteOperator).toHaveBeenCalledWith('op-5')
    expect(equipmentApi.remove).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(['my-operators'])).toEqual([{ id: 'op-5' }])
    expect(toastService.show).toHaveBeenCalledWith({ kind: 'success', title: 'تم إرسال طلب الحذف' })
  })

  it('refuses a second request while one is pending', async () => {
    const { result } = await renderHook(() => useMyListingOwnerActions(), { wrapper })
    result.current.handleDelete({
      ...operator,
      pendingDeletionRequest: { id: 'req-1', createdAt: '2026-12-22T00:00:00.000Z', status: 'PENDING' },
    })
    expect(toastService.confirm).not.toHaveBeenCalled()
    expect(toastService.show).toHaveBeenCalledWith({ kind: 'warning', title: 'يوجد طلب حذف قيد المراجعة بالفعل' })
  })
})
