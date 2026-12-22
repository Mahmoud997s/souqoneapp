import React from 'react'
import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useMyListingsScreen } from './useMyListingsScreen'
import { partsApi } from '../api/parts'
import { servicesApi } from '../api/services'
import { equipmentApi } from '../api/equipment'
import { listingsApi } from '../api/listings'
import { toastService, type ActionSheetOption } from '../store/toastStore'
import { useAuthStore } from '../store/authStore'
import { makeAuthUser } from '../__tests__/helpers/typedFixtures'
import type { MyListingItem, MyListingEntityType } from '../types/my-listings.types'

let mockItems: MyListingItem[] = []
const mockRefetch = jest.fn().mockResolvedValue(undefined)

jest.mock('expo-router', () => require('../__tests__/helpers/mockExpoRouter').createExpoRouterMock({
  router: { push: jest.fn() },
}))
jest.mock('./useAllMyListings', () => ({
  useAllMyListings: () => ({
    items: mockItems,
    isLoading: false,
    isFetchingNextPage: false,
    hasNextPage: false,
    fetchNextPage: jest.fn(),
    refetch: mockRefetch,
  }),
}))
jest.mock('../api/parts', () => ({
  partsApi: { archive: jest.fn(), restore: jest.fn(), markSold: jest.fn(), remove: jest.fn() },
}))
jest.mock('../api/services', () => ({
  servicesApi: { archive: jest.fn(), restore: jest.fn(), remove: jest.fn() },
}))
jest.mock('../api/listings', () => ({ listingsApi: { updateStatus: jest.fn(), remove: jest.fn() } }))
jest.mock('../api/equipment', () => ({
  equipmentApi: { update: jest.fn(), remove: jest.fn(), setOperatorAvailability: jest.fn() },
}))
jest.mock('../store/toastStore', () => ({
  toastService: { showActionSheet: jest.fn(), confirm: jest.fn(), show: jest.fn() },
}))

function makeItem(
  entityType: MyListingEntityType,
  rawStatus: string,
  raw: Record<string, unknown>,
  version = 2
): MyListingItem {
  return {
    id: `${entityType}-1`,
    entityType,
    normalizedStatus: 'active',
    rawStatus,
    title: 'إعلان',
    updatedAt: '2026-12-22T00:00:00.000Z',
    raw,
    version,
  }
}

function sheetOptions(): ActionSheetOption[] {
  return jest.mocked(toastService.showActionSheet).mock.calls[0][0].options
}

async function pickAndConfirm(option: ActionSheetOption) {
  jest.useFakeTimers()
  option.onPress?.()
  jest.advanceTimersByTime(400)
  jest.useRealTimers()
  const { onConfirm } = jest.mocked(toastService.confirm).mock.calls[0][0]
  await act(async () => {
    await onConfirm?.()
  })
}

describe('useMyListingsScreen — parts, services and operators (TASK 4b)', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    jest.clearAllMocks()
    mockItems = []
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    useAuthStore.setState({ user: makeAuthUser({ id: 'u-1', phone: '+96891234567' }), isLoggedIn: true })
  })

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  async function renderScreen() {
    const { result } = await renderHook(() => useMyListingsScreen(), { wrapper })
    return result
  }

  it.each([
    ['a part for sale', makeItem('part', 'ACTIVE', { dealType: 'SALE' }), ['تعليم كمباع', 'أرشفة']],
    ['a wanted part', makeItem('part', 'ACTIVE', { dealType: 'WANTED' }), ['إيقاف البحث']],
    ['an archived part', makeItem('part', 'ARCHIVED', { dealType: 'SALE' }), ['استعادة']],
    ['an active service', makeItem('service', 'ACTIVE', {}), ['أرشفة']],
    ['an archived service', makeItem('service', 'ARCHIVED', {}), ['إعادة نشر']],
    ['an available operator', makeItem('operator', 'ACTIVE', { isAvailableForWork: true }), ['غير متاح حالياً']],
    ['an unavailable operator', makeItem('operator', 'ACTIVE', { isAvailableForWork: false }), ['متاح للعمل الآن']],
  ])('%s offers %j', async (_name, item, labels) => {
    const result = await renderScreen()
    result.current.handleStatusChange(item)
    expect(sheetOptions().map((option) => option.text)).toEqual(labels)
  })

  it.each([
    ['part', 'markSold', makeItem('part', 'ACTIVE', { dealType: 'SALE' }, 7), 0, jest.mocked(partsApi.markSold)],
    ['part', 'stopSearch', makeItem('part', 'ACTIVE', { dealType: 'WANTED' }, 7), 0, jest.mocked(partsApi.archive)],
    ['service', 'restore', makeItem('service', 'ARCHIVED', {}, 7), 0, jest.mocked(servicesApi.restore)],
  ] as const)('%s %s sends the version to its endpoint and reloads my listings', async (_section, _action, item, index, endpoint) => {
    const result = await renderScreen()
    result.current.handleStatusChange(item)
    await pickAndConfirm(sheetOptions()[index])

    expect(endpoint).toHaveBeenCalledWith(item.id, 7)
    expect(mockRefetch).toHaveBeenCalled()
  })

  it('a part row without a server version is reloaded instead of sending a guessed version', async () => {
    const result = await renderScreen()
    result.current.handleStatusChange({ ...makeItem('part', 'ACTIVE', { dealType: 'SALE' }), version: undefined })

    expect(toastService.showActionSheet).not.toHaveBeenCalled()
    expect(toastService.show).toHaveBeenCalledWith({ kind: 'error', title: 'تعذّر تنفيذ الإجراء. حاول مرة أخرى.' })
    expect(mockRefetch).toHaveBeenCalled()
    expect(partsApi.markSold).not.toHaveBeenCalled()
    expect(partsApi.archive).not.toHaveBeenCalled()
  })

  it('gives the owner cards the same handlers on every render, so an unchanged card is not drawn again', async () => {
    const { result, rerender } = await renderHook(() => useMyListingsScreen(), { wrapper })
    const first = result.current
    await rerender({})

    expect(result.current.handleStatusChange).toBe(first.handleStatusChange)
    expect(result.current.handleEdit).toBe(first.handleEdit)
    expect(result.current.handleView).toBe(first.handleView)
    expect(result.current.handleDelete).toBe(first.handleDelete)
    expect(result.current.isEditSupported).toBe(first.isEditSupported)
    expect(result.current.getBusyAction).toBe(first.getBusyAction)
  })

  it('switches an operator off right away, without a confirmation step', async () => {
    const result = await renderScreen()
    result.current.handleStatusChange(makeItem('operator', 'ACTIVE', { isAvailableForWork: true }))
    await act(async () => {
      sheetOptions()[0].onPress?.()
    })
    expect(equipmentApi.setOperatorAvailability).toHaveBeenCalledWith('operator-1', false)
    expect(toastService.confirm).not.toHaveBeenCalled()
  })

  it('a car the server refuses to move (400 INVALID_STATUS_TRANSITION) gets the shared message, not a "sold" toast', async () => {
    jest.mocked(listingsApi.updateStatus).mockRejectedValueOnce({
      response: { status: 400, data: { code: 'INVALID_STATUS_TRANSITION' } },
    })
    const result = await renderScreen()
    result.current.handleStatusChange(makeItem('car', 'ARCHIVED', { dealType: 'SALE' }))
    await pickAndConfirm(sheetOptions()[0])

    expect(toastService.show).toHaveBeenCalledWith({
      kind: 'error',
      title: 'لا يمكن تغيير حالة الإعلان من حالته الحالية إلى الحالة المطلوبة.',
    })
  })

  it.each(['SOLD', 'SUSPENDED'])('a %s part cannot be edited', async (status) => {
    const result = await renderScreen()
    result.current.handleEdit(makeItem('part', status, { dealType: 'SALE' }))
    expect(toastService.show).toHaveBeenCalledWith({
      kind: 'warning',
      title: 'لا يمكن تعديل الإعلان إذا كان مباعاً أو موقوفاً',
    })
  })

  it('counts operators, shows them under their tab, and filters them by availability', async () => {
    mockItems = [
      makeItem('car', 'ACTIVE', { dealType: 'SALE' }),
      { ...makeItem('operator', 'ACTIVE', { isAvailableForWork: true }), id: 'op-on' },
      { ...makeItem('operator', 'ACTIVE', { isAvailableForWork: false }), id: 'op-off' },
    ]
    const result = await renderScreen()
    expect(result.current.categoryCounts).toEqual(expect.objectContaining({ all: 3, cars: 1, operators: 2 }))
    expect(result.current.groupedSections.map((section) => section.config.entityType)).toEqual(['car', 'operator'])

    await act(async () => {
      result.current.handleSelectCategory('operators')
    })
    expect(result.current.filteredData.map((item) => item.id)).toEqual(['op-on', 'op-off'])

    await act(async () => {
      result.current.setActiveSubFilter('UNAVAILABLE_FOR_WORK')
    })
    expect(result.current.filteredData.map((item) => item.id)).toEqual(['op-off'])
  })
})
