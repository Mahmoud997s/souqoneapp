import React from 'react'
import { render } from '@testing-library/react-native'
import ShareDeepLinkRedirectScreen, { resolveShareRedirectTarget } from '../../../app/s/[type]/[id]'
import {
  installNavigationGuard,
  resetNavigationGuard,
  shouldAllowNavigation,
} from '../../navigation/navigationGuard'

const mockReplace = jest.fn()
const mockUseLocalSearchParams = jest.fn()

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: jest.fn(),
    navigate: jest.fn(),
    back: jest.fn(),
  }),
  useLocalSearchParams: () => mockUseLocalSearchParams(),
  router: {
    push: jest.fn(),
    navigate: jest.fn(),
    replace: jest.fn(),
  },
}))

describe('app/s/[type]/[id] share deep-link redirect', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetNavigationGuard()
  })

  it.each([
    ['car', 'car-101', { pathname: '/cars/[id]', params: { id: 'car-101' } }],
    ['bus', 'bus-202', { pathname: '/buses/[id]', params: { id: 'bus-202' } }],
    ['equipment', 'eq_303', { pathname: '/equipment/[id]', params: { id: 'eq_303' } }],
    ['operator', 'op-404', { pathname: '/equipment/operators/[id]', params: { id: 'op-404' } }],
    ['part', 'part-505', { pathname: '/parts/[id]', params: { id: 'part-505' } }],
    ['service', 'srv-606', { pathname: '/services/[id]', params: { id: 'srv-606' } }],
    [' CAR ', '12345', { pathname: '/cars/[id]', params: { id: '12345' } }],
  ])('redirects valid type=%s and id=%s to %s via router.replace', async (type, id, expected) => {
    mockUseLocalSearchParams.mockReturnValue({ type, id })
    const tree = await render(React.createElement(ShareDeepLinkRedirectScreen))

    expect(tree.toJSON()).toBeNull()
    expect(mockReplace).toHaveBeenCalledTimes(1)
    expect(mockReplace).toHaveBeenCalledWith(expected)
  })

  it('picks the first value when expo-router returns array params', async () => {
    mockUseLocalSearchParams.mockReturnValue({ type: ['bus', 'car'], id: ['909', '111'] })
    await render(React.createElement(ShareDeepLinkRedirectScreen))

    expect(mockReplace).toHaveBeenCalledWith({ pathname: '/buses/[id]', params: { id: '909' } })
  })

  it.each([
    ['unknown', '123'],
    ['admin', '123'],
    ['', '123'],
    ['../cars', '123'],
    [undefined, '123'],
  ])('falls back to /(tabs) for unknown type=%s', async (type, id) => {
    mockUseLocalSearchParams.mockReturnValue({ type, id })
    await render(React.createElement(ShareDeepLinkRedirectScreen))

    expect(mockReplace).toHaveBeenCalledWith('/(tabs)')
  })

  it.each([
    ['car', '../other'],
    ['car', '123?redirect=evil'],
    ['car', '123#hash'],
    ['car', '123/extra'],
    ['car', '123 456'],
    ['car', ''],
    ['car', 'a'.repeat(65)],
    ['car', undefined],
  ])('falls back to /(tabs) for hostile or invalid id=%s', (type, id) => {
    expect(resolveShareRedirectTarget(type, id)).toBe('/(tabs)')
  })

  it('is not blocked by navigationGuard for /s/car/<id> or router.replace', () => {
    expect(shouldAllowNavigation('/s/car/101', 1000)).toBe(true)

    const underlyingReplace = jest.fn()
    const fakeRouter = {
      push: jest.fn(),
      navigate: jest.fn(),
      replace: underlyingReplace,
    }
    installNavigationGuard(fakeRouter as never)
    fakeRouter.replace('/cars/101' as never)
    fakeRouter.replace('/cars/101' as never)
    expect(underlyingReplace).toHaveBeenCalledTimes(2)
  })
})
