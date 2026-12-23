import { QueryClient } from '@tanstack/react-query'
import { deleteOwnedListing, sendOwnerStatusCommand, type OwnerStatusCommand } from '../ownerStatusCommands'
import { listingsApi } from '../../../api/listings'
import { busesApi } from '../../../api/buses'
import { equipmentApi } from '../../../api/equipment'
import { partsApi } from '../../../api/parts'
import { servicesApi } from '../../../api/services'
import { useHomeRemovedStore } from '../../../store/homeRemovedStore'

jest.mock('../../../api/listings', () => ({ listingsApi: { updateStatus: jest.fn() } }))
jest.mock('../../../api/buses', () => ({ busesApi: { update: jest.fn(), remove: jest.fn() } }))
jest.mock('../../../api/equipment', () => ({ equipmentApi: { update: jest.fn(), remove: jest.fn() } }))
jest.mock('../../../api/parts', () => ({
  partsApi: { archive: jest.fn(), restore: jest.fn(), markSold: jest.fn(), remove: jest.fn() },
}))
jest.mock('../../../api/services', () => ({
  servicesApi: { archive: jest.fn(), restore: jest.fn(), remove: jest.fn() },
}))

describe('owner status commands: one endpoint per section, always with the version', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    jest.clearAllMocks()
    queryClient = new QueryClient()
    useHomeRemovedStore.getState().clear()
  })

  it.each<[OwnerStatusCommand['section'], OwnerStatusCommand['actionId'], jest.Mock, unknown[]]>([
    ['car', 'markSold', jest.mocked(listingsApi.updateStatus), ['c1', 'mark-sold', 4]],
    ['car', 'stopSearch', jest.mocked(listingsApi.updateStatus), ['c1', 'archive', 4]],
    ['bus', 'markRented', jest.mocked(busesApi.update), ['c1', { version: 4, status: 'RENTED' }]],
    ['equipment', 'stopSearch', jest.mocked(equipmentApi.update), ['c1', { version: 4, status: 'ARCHIVED' }]],
    ['part', 'markSold', jest.mocked(partsApi.markSold), ['c1', 4]],
    ['part', 'stopSearch', jest.mocked(partsApi.archive), ['c1', 4]],
    ['part', 'restore', jest.mocked(partsApi.restore), ['c1', 4]],
    ['service', 'archive', jest.mocked(servicesApi.archive), ['c1', 4]],
    ['service', 'restore', jest.mocked(servicesApi.restore), ['c1', 4]],
  ])('%s %s calls its endpoint with the version', async (section, actionId, endpoint, args) => {
    await sendOwnerStatusCommand(queryClient, { section, id: 'c1', version: 4, actionId })
    expect(endpoint).toHaveBeenCalledWith(...args)
  })

  it("refreshes the section's caches after the server accepted the change", async () => {
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries')
    await sendOwnerStatusCommand(queryClient, { section: 'part', id: 'p1', version: 2, actionId: 'archive' })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['parts-detail', 'p1'] })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['my-listings'] })
  })

  it('leaves the caches alone when the server refuses the change', async () => {
    jest.mocked(servicesApi.restore).mockRejectedValueOnce({ response: { status: 409 } })
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries')
    await expect(
      sendOwnerStatusCommand(queryClient, { section: 'service', id: 's1', version: 1, actionId: 'restore' })
    ).rejects.toEqual({ response: { status: 409 } })
    expect(invalidate).not.toHaveBeenCalled()
  })

  it('refuses an action that is not a status change of the section, and sends nothing', async () => {
    await expect(
      sendOwnerStatusCommand(queryClient, { section: 'service', id: 's1', version: 1, actionId: 'markSold' })
    ).rejects.toThrow('does not change a service listing')
    expect(servicesApi.archive).not.toHaveBeenCalled()
    expect(servicesApi.restore).not.toHaveBeenCalled()
  })

  describe('an open home', () => {
    const removedFromHome = () => [...useHomeRemovedStore.getState().keys]

    it.each<[OwnerStatusCommand['section'], OwnerStatusCommand['actionId'], string]>([
      ['car', 'markSold', 'CAR:x1'],
      ['bus', 'markRented', 'BUS:x1'],
      ['equipment', 'pause', 'EQUIPMENT:x1'],
      ['part', 'archive', 'PART:x1'],
      ['service', 'archive', 'SERVICE:x1'],
    ])('drops a %s after %s and shows it again once it is active', async (section, actionId, key) => {
      await sendOwnerStatusCommand(queryClient, { section, id: 'x1', version: 1, actionId })
      expect(removedFromHome()).toEqual([key])

      await sendOwnerStatusCommand(queryClient, { section, id: 'x1', version: 2, actionId: 'restore' })
      expect(removedFromHome()).toEqual([])
    })

    it('drops a deleted listing', async () => {
      await deleteOwnedListing(queryClient, 'part', 'p9')

      expect(removedFromHome()).toEqual(['PART:p9'])
    })

    it('keeps the listing when the server refuses the change', async () => {
      jest.mocked(partsApi.remove).mockRejectedValueOnce(new Error('network'))

      await expect(deleteOwnedListing(queryClient, 'part', 'p9')).rejects.toThrow('network')

      expect(removedFromHome()).toEqual([])
    })
  })

  it('a delete removes the detail cache of the deleted listing', async () => {
    const remove = jest.spyOn(queryClient, 'removeQueries')
    await deleteOwnedListing(queryClient, 'service', 's9')
    expect(servicesApi.remove).toHaveBeenCalledWith('s9')
    expect(remove).toHaveBeenCalledWith({ queryKey: ['services-detail', 's9'] })
  })
})
