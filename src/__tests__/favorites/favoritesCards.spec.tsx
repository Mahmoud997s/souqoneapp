import React from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router } from 'expo-router'
import FavoritesScreen from '../../../app/profile/favorites'
import { favoritesApi } from '../../api/favorites'
import { NavVisibilityProvider } from '../../context/NavVisibilityContext'
import { useAuthStore } from '../../store/authStore'
import { axiosOk, makeAuthUser } from '../helpers/typedFixtures'

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ push: jest.fn() }),
  router: { push: jest.fn(), back: jest.fn() },
}))
jest.mock('../../api/favorites', () => ({ favoritesApi: { getAll: jest.fn(), ids: jest.fn(), add: jest.fn() } }))

const HIDDEN = { includeHiddenElements: true }

const ad = (id: string, title: string, changes: object = {}) => ({
  id,
  title,
  user: { id: 'seller-1', displayName: 'أحمد الهنائي' },
  ...changes,
})
/** As GET /favorites answers: the ad sits under its own section's name. */
const SAVED = [
  { entityType: 'LISTING', entityId: 'car-1', listing: ad('car-1', 'تويوتا كامري') },
  { entityType: 'BUS_LISTING', entityId: 'bus-1', busListing: ad('bus-1', 'تويوتا كوستر') },
  { entityType: 'EQUIPMENT_LISTING', entityId: 'eq-1', equipmentListing: ad('eq-1', 'رافعة شوكية') },
  { entityType: 'SPARE_PART', entityId: 'part-1', sparePart: ad('part-1', 'فلتر هواء') },
  { entityType: 'CAR_SERVICE', entityId: 'srv-1', carService: ad('srv-1', 'فحص كمبيوتر') },
  { entityType: 'OPERATOR_LISTING', entityId: 'op-1', operatorListing: ad('op-1', 'مشغل حفار', { user: { id: 'op', displayName: 'سالم البلوشي' } }) },
  { entityType: 'JOB', entityId: 'job-1', job: ad('job-1', 'مطلوب فني') },
]

let client: QueryClient

function saved(rows: typeof SAVED) {
  jest.mocked(favoritesApi.getAll).mockResolvedValue(axiosOk({ items: rows }))
  jest.mocked(favoritesApi.ids).mockResolvedValue(axiosOk(rows.map((row) => `${row.entityType}:${row.entityId}`)))
}

async function openFavorites() {
  await render(
    <QueryClientProvider client={client}>
      <NavVisibilityProvider>
        <FavoritesScreen />
      </NavVisibilityProvider>
    </QueryClientProvider>
  )
  await act(async () => undefined)
}

async function openLoadedFavorites() {
  await openFavorites()
  await waitFor(() => expect(screen.queryByTestId('favorites-skeleton')).toBeNull())
}

beforeEach(() => {
  jest.clearAllMocks()
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  useAuthStore.setState({ isLoggedIn: true, user: makeAuthUser({ id: 'viewer-1' }) })
})
afterEach(() => client.clear())

describe('the saved ads', () => {
  it.each(SAVED.filter(({ entityType }) => entityType !== 'JOB').map((row) => [row.entityType, row] as const))(
    'shows a saved %s on its card',
    async (entityType, row) => {
      saved([row])
      await openLoadedFavorites()
      expect(screen.getAllByTestId(entityType === 'OPERATOR_LISTING' ? 'operator-card' : 'listing-card')).toHaveLength(1)
    }
  )

  it('leaves jobs out', async () => {
    saved(SAVED.slice(-1))
    await openLoadedFavorites()
    expect(screen.getByTestId('favorites-empty-state')).toBeTruthy()
  })

  it('names the seller, and opens the ad that was pressed', async () => {
    saved(SAVED.slice(1, 2))
    await openLoadedFavorites()

    expect(screen.getByText('أحمد الهنائي', HIDDEN)).toBeTruthy()
    await fireEvent.press(screen.getByTestId('listing-card-open'))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/buses/[id]', params: { id: 'bus-1' } })
  })

  it('takes an ad out of the list when its heart is pressed', async () => {
    saved(SAVED.slice(0, 2))
    await openLoadedFavorites()
    jest.mocked(favoritesApi.add).mockResolvedValue(axiosOk({ favorited: false }))
    saved(SAVED.slice(1, 2))

    await fireEvent.press(screen.getAllByRole('button', { name: 'إزالة من المفضلة' })[0])

    await waitFor(() => expect(screen.queryByText('تويوتا كامري', HIDDEN)).toBeNull())
    expect(favoritesApi.add).toHaveBeenCalledWith('LISTING', 'car-1')
    expect(screen.getByText('تويوتا كوستر', HIDDEN)).toBeTruthy()
  })

  it('shows the shape of the cards while they load', async () => {
    jest.mocked(favoritesApi.getAll).mockReturnValue(new Promise(() => undefined))
    jest.mocked(favoritesApi.ids).mockResolvedValue(axiosOk([]))
    await openFavorites()
    expect(screen.getAllByTestId('card-skeleton')).toHaveLength(3)
  })
})
