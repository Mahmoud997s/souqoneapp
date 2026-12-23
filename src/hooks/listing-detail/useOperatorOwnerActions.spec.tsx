import React from 'react'
import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useOperatorOwnerActions } from './useOperatorOwnerActions'
import { equipmentApi } from '../../api/equipment'
import type { OperatorDetailViewModel } from '../../types/operatorDetailViewModel.types'
import * as phoneGuard from '../../utils/profilePhoneGuard'
import { useAuthStore } from '../../store/authStore'
import type { OperatorDetailApi } from '../../types/operatorDetailApi.types'
import type { OperatorListing } from '../../types/equipment.types'

let mockAuthUser: { id: string; phone?: string | null } | null = { id: 'owner-1', phone: '96891234567' }

jest.mock('../../api/equipment', () => ({
  equipmentApi: {
    deleteOperator: jest.fn(),
    cancelOperatorDeletionRequest: jest.fn(),
    setOperatorAvailability: jest.fn(),
  },
}))

jest.mock('../../store/authStore', () => ({
  useAuthStore: Object.assign(
    jest.fn((selector) => selector({ user: mockAuthUser })),
    {
      getState: jest.fn(() => ({ user: mockAuthUser })),
    }
  ),
}))

const sampleOperatorVm: OperatorDetailViewModel = {
  id: 'op-10',
  title: 'مشغل رافعة محترف',
  description: 'وصف المشغل',
  operatorType: 'OPERATOR',
  operatorTypeLabel: 'مشغل معدات',
  specializations: [],
  equipmentTypes: [],
  certifications: [],
  rates: {
    currency: 'ر.ع',
    isNegotiable: false,
    primaryLabel: 'السعر عند التواصل',
    hasAnyRate: false,
  },
  seller: {
    id: 'owner-1',
    name: 'سالم الشامسي',
    username: 'salem',
    isVerified: true,
    memberSinceLabel: 'عضو منذ 2024',
  },
  location: {
    fullLocationText: 'مسقط، السيب',
    hasCoordinates: false,
  },
  whatsappEnabled: true,
  isAvailableForWork: true,
  viewCount: 150,
  postedAtLabel: 'منذ يومين',
  status: 'ACTIVE',
  hiddenByOwnerStatus: false,
  pendingDeletion: null,
}

const askedToDelete = (requestedAt: Date): OperatorDetailViewModel => ({
  ...sampleOperatorVm,
  pendingDeletion: {
    id: 'del-req-5',
    requestedAt: requestedAt.toISOString(),
    requestedAtLabel: 'منذ قليل',
    status: 'PENDING',
  },
})

describe('useOperatorOwnerActions', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    jest.clearAllMocks()
    mockAuthUser = { id: 'owner-1' }
    queryClient = new QueryClient()
  })

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  it('provides edit, the availability switch and delete when no deletion is pending', async () => {
    const { result } = await renderHook(() => useOperatorOwnerActions(sampleOperatorVm), {
      wrapper,
    })

    expect(result.current.actions.map((a) => a.id)).toEqual(['edit', 'toggleAvailability', 'delete'])
    expect(result.current.actions[2].label).toBe('طلب حذف')
    expect(result.current.actions[2].requiresConfirm).toBe(true)
    expect(result.current.viewCount).toBe(150)
  })

  it('provides edit and cancel deletion while the request can still be taken back', async () => {
    const { result } = await renderHook(() => useOperatorOwnerActions(askedToDelete(new Date())), {
      wrapper,
    })

    expect(result.current.actions.map((a) => a.id)).toEqual(['edit', 'toggleAvailability', 'cancelDeletion'])
    expect(result.current.actions[2].label).toBe('إلغاء طلب الحذف')
    expect(result.current.actions[2].tone).toBe('primary')
    expect(result.current.actions.find((a) => a.id === 'delete')).toBeUndefined()
  })

  it('offers neither delete nor cancel once the request is older than a day', async () => {
    const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000)
    const { result } = await renderHook(() => useOperatorOwnerActions(askedToDelete(twoDaysAgo)), { wrapper })
    expect(result.current.actions.map((a) => a.id)).toEqual(['edit', 'toggleAvailability'])
  })

  it('hides all owner actions when user is not the owner', async () => {
    mockAuthUser = { id: 'visitor-2' }

    const { result } = await renderHook(() => useOperatorOwnerActions(sampleOperatorVm), {
      wrapper,
    })

    expect(result.current.actions).toEqual([])
  })

  it('executes delete action and invokes equipmentApi.deleteOperator', async () => {
    ;(equipmentApi.deleteOperator as jest.Mock).mockResolvedValueOnce({
      data: { message: 'تم تقديم طلب الحذف بنجاح' },
    })

    const { result } = await renderHook(() => useOperatorOwnerActions(sampleOperatorVm), {
      wrapper,
    })

    await act(async () => {
      await result.current.run('delete')
    })

    expect(equipmentApi.deleteOperator).toHaveBeenCalledWith('op-10')
  })

  it('executes cancel deletion action with deletion request ID', async () => {
    ;(equipmentApi.cancelOperatorDeletionRequest as jest.Mock).mockResolvedValueOnce({
      data: { id: 'del-req-5', status: 'CANCELLED' },
    })

    const { result } = await renderHook(() => useOperatorOwnerActions(askedToDelete(new Date())), {
      wrapper,
    })

    await act(async () => {
      await result.current.run('cancelDeletion')
    })

    expect(equipmentApi.cancelOperatorDeletionRequest).toHaveBeenCalledWith('del-req-5')
  })

  it('guards edit action with promptProfilePhoneRequired when phone missing', async () => {
    (useAuthStore.getState as jest.Mock).mockReturnValue({
      user: { id: 'user-1', phone: null },
    })
    const phoneSpy = jest.spyOn(phoneGuard, 'promptProfilePhoneRequired').mockImplementation(() => {})

    const { result } = await renderHook(() => useOperatorOwnerActions(sampleOperatorVm), {
      wrapper,
    })

    await act(async () => {
      await result.current.run('edit')
    })

    expect(phoneSpy).toHaveBeenCalled()
  })

  describe('availability switch', () => {
    const detailRow = { id: 'op-10', isAvailableForWork: true }
    const myOperators = [
      { id: 'op-10', isAvailableForWork: true },
      { id: 'op-11', isAvailableForWork: true },
    ]

    function seedCaches() {
      queryClient.setQueryData(['operator-detail', 'op-10', 'auth'], { ...detailRow })
      queryClient.setQueryData(['my-operators'], myOperators.map((row) => ({ ...row })))
    }

    function cachedAvailability() {
      return {
        detail: queryClient.getQueryData<Pick<OperatorDetailApi, 'isAvailableForWork'>>(['operator-detail', 'op-10', 'auth'])
          ?.isAvailableForWork,
        mine: queryClient
          .getQueryData<Pick<OperatorListing, 'id' | 'isAvailableForWork'>[]>(['my-operators'])
          ?.map((row) => row.isAvailableForWork),
      }
    }

    it.each([
      [true, 'غير متاح حالياً'],
      [false, 'متاح للعمل الآن'],
    ])('labels the switch with the status it moves to (available: %s)', async (isAvailableForWork, label) => {
      const { result } = await renderHook(
        () => useOperatorOwnerActions({ ...sampleOperatorVm, isAvailableForWork }),
        { wrapper }
      )
      expect(result.current.actions.find((a) => a.id === 'toggleAvailability')?.label).toBe(label)
    })

    it('shows the new value before the server answers, then sends it', async () => {
      seedCaches()
      let answer!: () => void
      ;(equipmentApi.setOperatorAvailability as jest.Mock).mockImplementationOnce(
        () => new Promise<void>((resolve) => { answer = resolve })
      )
      const { result } = await renderHook(() => useOperatorOwnerActions(sampleOperatorVm), { wrapper })

      let running!: Promise<void>
      await act(async () => {
        running = result.current.run('toggleAvailability')
      })
      expect(cachedAvailability()).toEqual({ detail: false, mine: [false, true] })
      expect(equipmentApi.setOperatorAvailability).toHaveBeenCalledWith('op-10', false)

      await act(async () => {
        answer()
        await running
      })
      expect(cachedAvailability()).toEqual({ detail: false, mine: [false, true] })
    })

    it('puts the previous value back when the server refuses', async () => {
      seedCaches()
      const refused = { response: { status: 403 } }
      ;(equipmentApi.setOperatorAvailability as jest.Mock).mockRejectedValueOnce(refused)
      const { result } = await renderHook(() => useOperatorOwnerActions(sampleOperatorVm), { wrapper })

      let caught: unknown
      await act(async () => {
        try {
          await result.current.run('toggleAvailability')
        } catch (e) {
          caught = e
        }
      })

      expect(caught).toBe(refused)
      expect(cachedAvailability()).toEqual({ detail: true, mine: [true, true] })
    })
  })
})
