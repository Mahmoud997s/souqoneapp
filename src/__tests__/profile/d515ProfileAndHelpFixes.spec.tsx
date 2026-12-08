import fs from 'fs'
import path from 'path'
import React from 'react'
import { StyleSheet } from 'react-native'
import { render, renderHook } from '@testing-library/react-native'
import { SupportHelpButton } from '../../components/ui/SupportHelpButton'
import { Colors } from '../../constants/colors'
import { useProfileOverview } from '../../hooks/useProfileOverview'
import { useAuthStore } from '../../store/authStore'

let mockLoadingOperators = true
let mockOperatorsData: unknown[] | undefined = undefined

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => false,
  },
  useFocusEffect: jest.fn(),
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}))

jest.mock('../../hooks/useListings', () => ({
  useMyListings: () => ({ data: undefined, isError: false, isRefetching: false, refetch: jest.fn() }),
}))

jest.mock('../../features/favorites/useFavoriteIds', () => ({
  useFavoriteIds: () => ({ ids: new Set(), data: undefined, isError: false, refetch: jest.fn() }),
}))

jest.mock('../../hooks/useEquipment', () => ({
  useMyOperators: () => ({ data: mockOperatorsData, isLoading: mockLoadingOperators }),
}))

jest.mock('../../hooks/useOperatorNavigation', () => ({
  useOperatorNavigation: () => ({ navigateToAddOperator: jest.fn() }),
}))

jest.mock('../../utils/profileCountsStorage', () => ({
  readProfileCounts: jest.fn().mockResolvedValue(null),
  writeProfileCounts: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('../../api/locations', () => ({
  locationsApi: { getGovernorates: jest.fn().mockResolvedValue({ data: [] }) },
}))

describe('D-515 G4 Help button, handle isolation, and My Account speed (N7, N4, N8)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockLoadingOperators = true
    mockOperatorsData = undefined
    useAuthStore.setState({
      user: { id: 'u-1', username: 'mahmoud', displayName: 'محمود' } as never,
      isLoggedIn: true,
      isGuest: false,
    })
  })

  it('N7: SupportHelpButton defaults to white background with >=44pt touch height', async () => {
    const screen = await render(<SupportHelpButton />)
    const btn = screen.getByRole('button')
    const style = StyleSheet.flatten(btn.props.style)
    expect(style.backgroundColor).toBe(Colors.white)
    expect(style.minHeight).toBeGreaterThanOrEqual(44)
  })

  it('N7: SupportHelpButton is rendered after Logout on Profile and Settings screens', () => {
    const profileSrc = fs.readFileSync(path.resolve(__dirname, '../../../app/(tabs)/profile.tsx'), 'utf8')
    expect(profileSrc.indexOf('<SupportHelpButton')).toBeGreaterThan(profileSrc.indexOf('<ProfileLogoutSection'))

    const settingsSrc = fs.readFileSync(path.resolve(__dirname, '../../../app/profile/settings.tsx'), 'utf8')
    expect(settingsSrc.indexOf('<SupportHelpButton')).toBeGreaterThan(settingsSrc.indexOf('handleLogout'))
  })

  it('N4 & N8: handle isolates @ at start with LRI/PDI and fixed-height skeleton row renders immediately while loading', async () => {
    const { result } = await renderHook(() => useProfileOverview())
    expect(result.current.handle).toBe('\u2066@mahmoud\u2069')
    expect(result.current.activitiesItems.some((item) => item.isSkeleton === true)).toBe(true)
  })
})
