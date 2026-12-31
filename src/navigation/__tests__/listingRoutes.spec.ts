import { renderHook, act } from '@testing-library/react-native'
import {
  buildListingShareUrl,
  detailRoute,
  editRoute,
  hrefToPath,
  parseEditStartStep,
  loginRoute,
  postEntryRoute,
} from '../listingRoutes'
import { useListingNavigation } from '../useListingNavigation'
import { useAuthStore } from '../../store/authStore'

const mockPush = jest.fn()
const mockReplace = jest.fn()

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}))

describe('listingRoutes', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({ isLoggedIn: true })
  })

  it.each([
    ['LISTING', '101', { pathname: '/cars/[id]', params: { id: '101' } }, { pathname: '/cars/edit/[id]', params: { id: '101' } }, 'https://souqoneom.com/s/car/101'],
    ['car', '101', { pathname: '/cars/[id]', params: { id: '101' } }, { pathname: '/cars/edit/[id]', params: { id: '101' } }, 'https://souqoneom.com/s/car/101'],
    ['BUS_LISTING', '202', { pathname: '/buses/[id]', params: { id: '202' } }, { pathname: '/buses/edit/[id]', params: { id: '202' } }, 'https://souqoneom.com/s/bus/202'],
    ['bus', '202', { pathname: '/buses/[id]', params: { id: '202' } }, { pathname: '/buses/edit/[id]', params: { id: '202' } }, 'https://souqoneom.com/s/bus/202'],
    ['EQUIPMENT_LISTING', '303', { pathname: '/equipment/[id]', params: { id: '303' } }, { pathname: '/equipment/edit/[id]', params: { id: '303' } }, 'https://souqoneom.com/s/equipment/303'],
    ['equipment', '303', { pathname: '/equipment/[id]', params: { id: '303' } }, { pathname: '/equipment/edit/[id]', params: { id: '303' } }, 'https://souqoneom.com/s/equipment/303'],
    ['OPERATOR_LISTING', '404', { pathname: '/equipment/operators/[id]', params: { id: '404' } }, { pathname: '/equipment/operators/edit/[id]', params: { id: '404' } }, 'https://souqoneom.com/s/operator/404'],
    ['operator', '404', { pathname: '/equipment/operators/[id]', params: { id: '404' } }, { pathname: '/equipment/operators/edit/[id]', params: { id: '404' } }, 'https://souqoneom.com/s/operator/404'],
    ['SPARE_PART', '505', { pathname: '/parts/[id]', params: { id: '505' } }, { pathname: '/parts/edit/[id]', params: { id: '505' } }, 'https://souqoneom.com/s/part/505'],
    ['part', '505', { pathname: '/parts/[id]', params: { id: '505' } }, { pathname: '/parts/edit/[id]', params: { id: '505' } }, 'https://souqoneom.com/s/part/505'],
    ['CAR_SERVICE', '606', { pathname: '/services/[id]', params: { id: '606' } }, { pathname: '/services/edit/[id]', params: { id: '606' } }, 'https://souqoneom.com/s/service/606'],
    ['service', '606', { pathname: '/services/[id]', params: { id: '606' } }, { pathname: '/services/edit/[id]', params: { id: '606' } }, 'https://souqoneom.com/s/service/606'],
  ])(
    'maps %s (%s) to detailRoute, editRoute, shareUrl=%s',
    (entityType, id, expectedDetail, expectedEdit, expectedShare) => {
      expect(detailRoute(entityType, id)).toEqual(expectedDetail)
      expect(editRoute(entityType, id)).toEqual(expectedEdit)
      expect(buildListingShareUrl(entityType, id)).toBe(expectedShare)
    }
  )

  it('hrefToPath derives the string path from typed Href objects without duplicating the route table', () => {
    expect(hrefToPath(detailRoute('LISTING', '101'))).toBe('/cars/101')
    expect(hrefToPath(detailRoute('BUS_LISTING', '202'))).toBe('/buses/202')
    expect(hrefToPath(detailRoute('OPERATOR_LISTING', '404'))).toBe('/equipment/operators/404')
    expect(hrefToPath(editRoute('EQUIPMENT_LISTING', '303'))).toBe('/equipment/edit/303')
  })

  it('returns canonical postEntryRoute and loginRoute', () => {
    expect(postEntryRoute()).toBe('/(modals)/post-category')
    expect(loginRoute()).toBe('/(auth)/login')
    expect(loginRoute('/cars/12')).toBe('/(auth)/login?redirect=%2Fcars%2F12')
    expect(loginRoute('//evil.com')).toBe('/(auth)/login')
  })

  it('an edit asked to start at the images step opens each wizard on its images step', () => {
    expect(editRoute('BUS_LISTING', 'bus-1', 'images')).toEqual({ pathname: '/buses/edit/[id]', params: { id: 'bus-1', step: 'images' } })
    expect(editRoute('EQUIPMENT_LISTING', 'eq-1', 'images')).toEqual({ pathname: '/equipment/edit/[id]', params: { id: 'eq-1', step: 'images' } })
    expect(hrefToPath(editRoute('BUS_LISTING', 'bus-1', 'images'))).toBe('/buses/edit/bus-1?step=images')
    expect(editRoute('CAR_SERVICE', 'srv-1', 'images')).toEqual({ pathname: '/services/edit/[id]', params: { id: 'srv-1', step: 'images' } })
  })

  it('parseEditStartStep only accepts images', () => {
    expect(parseEditStartStep('images')).toBe('images')
    expect(parseEditStartStep(['images'])).toBe('images')
    expect(parseEditStartStep('pricing')).toBeUndefined()
    expect(parseEditStartStep(undefined)).toBeUndefined()
  })

  it('useListingNavigation opens an edit without reading the ad', async () => {
    const { result } = await renderHook(() => useListingNavigation())

    await act(async () => {
      result.current.editListing('CAR_SERVICE', 'srv-99', 'images')
    })

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/services/edit/[id]', params: { id: 'srv-99', step: 'images' } })
  })

  it('useListingNavigation routes openListing, openPostListing (auth check), and goToLogin', async () => {
    const { result } = await renderHook(() => useListingNavigation())

    act(() => {
      result.current.openListing('BUS_LISTING', 'b-1')
    })
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/buses/[id]', params: { id: 'b-1' } })

    await act(async () => {
      useAuthStore.setState({ isLoggedIn: false })
    })
    await act(async () => {
      result.current.openPostListing({ requireAuth: true })
    })
    expect(mockPush).toHaveBeenCalledWith('/(auth)/login?redirect=%2F(modals)%2Fpost-category')

    await act(async () => {
      useAuthStore.setState({ isLoggedIn: true })
    })
    await act(async () => {
      result.current.openPostListing({ requireAuth: true })
    })
    expect(mockPush).toHaveBeenCalledWith('/(modals)/post-category')

    act(() => {
      result.current.goToLogin('/cars/5', 'replace')
    })
    expect(mockReplace).toHaveBeenCalledWith('/(auth)/login?redirect=%2Fcars%2F5')
  })
})
