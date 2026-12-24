import React from 'react'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { OwnerBar } from '../components/bars/OwnerBar'
import { buildCarOwnerActions } from '../../../utils/listing-detail/ownerActionMatrix'
import { useListingOwnerStatusActions } from '../../../hooks/listing-detail/useListingOwnerStatusActions'
import { useOperatorOwnerActions } from '../../../hooks/listing-detail/useOperatorOwnerActions'
import { busesApi } from '../../../api/buses'
import { equipmentApi } from '../../../api/equipment'
import { useAuthStore } from '../../../store/authStore'
import { makeAuthUser, makeBusDetail } from '../../../__tests__/helpers/typedFixtures'
import { mapBusDetail } from '../../../utils/listing-detail/mapBusDetail'
import { mapOperatorDetail } from '../../../utils/listing-detail/mapOperatorDetail'
import type { OwnerBusyAction } from '../../../types/ownerActions.types'

jest.mock('../../../api/buses', () => ({
  busesApi: { remove: jest.fn(), update: jest.fn() },
}))

jest.mock('../../../api/equipment', () => ({
  equipmentApi: { deleteOperator: jest.fn(), cancelOperatorDeletionRequest: jest.fn() },
}))

const ACTIONS = buildCarOwnerActions('ACTIVE', 'SALE').filter(({ id }) => id === 'edit' || id === 'delete')

describe('the owner bar while one of its actions is being sent', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it.each<[OwnerBusyAction, string]>([
    ['delete', 'btn-owner-delete'],
    ['edit', 'btn-owner-edit'],
    ['markSold', 'btn-owner-manage-status'],
  ])('during %s spins that button alone and takes no press', async (busyAction, spinning) => {
    const onAction = jest.fn()
    const onManageStatus = jest.fn()
    await render(
      <OwnerBar actions={ACTIONS} busyAction={busyAction} onAction={onAction} onManageStatus={onManageStatus} onSupport={null} />,
    )
    const buttons = ['btn-owner-edit', 'btn-owner-manage-status', 'btn-owner-delete']
    for (const button of buttons) {
      expect(screen.queryByTestId(`${button}-spinner`) !== null).toBe(button === spinning)
      await fireEvent.press(screen.getByTestId(button))
    }
    expect(onAction).not.toHaveBeenCalled()
    expect(onManageStatus).not.toHaveBeenCalled()
  })

  describe('Hooks: double-tap guard and finally reset', () => {
    function createWrapper() {
      const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
      return ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={qc}>{children}</QueryClientProvider>
      )
    }

    it('the bus owner actions block concurrent double-tap and resets busyAction in finally on rejection', async () => {
      let rejectDelete!: (err: Error) => void
      ;(busesApi.remove as jest.Mock).mockImplementationOnce(
        () =>
          new Promise((_, rej) => {
            rejectDelete = rej
          })
      )

      const vm = mapBusDetail(
        makeBusDetail({
          id: 'bus-1',
          status: 'ACTIVE',
          dealType: 'SALE',
          hasContract: false,
          version: 1,
          viewCount: 5,
        }),
        { isAuthenticated: true }
      )

      const { result } = await renderHook(() => useListingOwnerStatusActions('bus', vm), {
        wrapper: createWrapper(),
      })

      let firstPromise!: Promise<void>
      await act(async () => {
        firstPromise = result.current.run('delete')
        void result.current.run('delete')
      })

      expect(busesApi.remove).toHaveBeenCalledTimes(1)
      expect(result.current.busyAction).toBe('delete')

      await act(async () => {
        rejectDelete(new Error('network fail'))
        await expect(firstPromise).rejects.toThrow('network fail')
      })

      expect(result.current.busyAction).toBeNull()
      expect(result.current.busy).toBe(false)
    })

    it('useOperatorOwnerActions sets busyAction="cancelDeletion" during cancel and resets in finally', async () => {
      useAuthStore.setState({ user: makeAuthUser({ id: 'owner-1', phone: '+96891234567' }) })
      let resolveCancel!: () => void
      ;(equipmentApi.cancelOperatorDeletionRequest as jest.Mock).mockImplementationOnce(
        () =>
          new Promise<void>((res) => {
            resolveCancel = res
          })
      )

      const vm = mapOperatorDetail({
        id: 'op-1',
        title: 'مشغل',
        slug: 'op-1',
        operatorType: 'OPERATOR',
        equipmentTypes: ['EXCAVATOR'],
        isAvailableForWork: true,
        userId: 'owner-1',
        user: { id: 'owner-1', username: 'owner', createdAt: '2026-01-01T00:00:00Z' },
        pendingDeletionRequest: {
          id: 'req-9',
          status: 'PENDING',
          createdAt: new Date().toISOString(),
        },
        viewCount: 3,
        status: 'ACTIVE',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      })

      const rendered = await renderHook(() => useOperatorOwnerActions(vm), {
        wrapper: createWrapper(),
      })

      let promise!: Promise<void>
      await act(async () => {
        promise = rendered.result.current.run('cancelDeletion')
        void rendered.result.current.run('cancelDeletion')
      })

      expect(equipmentApi.cancelOperatorDeletionRequest).toHaveBeenCalledTimes(1)
      expect(rendered.result.current.busyAction).toBe('cancelDeletion')

      await act(async () => {
        resolveCancel()
        await promise
      })

      expect(rendered.result.current.busyAction).toBeNull()
    })
  })
})
