import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import EquipmentBrowseScreen from '../../../app/equipment/browse'
import { mapEquipmentToCard } from '../../utils/mappers'
import { router } from 'expo-router'

const equipment = [
  mapEquipmentToCard({
    id: 'eq-1', title: 'حفارة كاتربيلر 320D', dealType: 'SALE', condition: 'USED', price: 25000, governorate: 'مسقط',
    equipmentType: 'EXCAVATOR', make: 'Caterpillar', year: 2021, hoursUsed: 3500,
  }),
  mapEquipmentToCard({
    id: 'eq-2', title: 'رافعة شوكية تويوتا 3 طن', dealType: 'RENTAL', dailyPrice: 35, governorate: 'مسقط',
    equipmentType: 'FORKLIFT', make: 'Toyota', year: 2023, hoursUsed: 400, withOperator: true,
  }),
]

const mockUseEquipmentInfinite = jest.fn()

jest.mock('../../hooks/useEquipment', () => ({
  useEquipmentInfinite: (...args: any[]) => mockUseEquipmentInfinite(...args),
}))

jest.mock('../../hooks/useScrollAwareNav', () => ({
  useScrollAwareNav: () => ({
    scrollHandler: jest.fn(),
  }),
}))

jest.mock('../../context/NavVisibilityContext', () => ({
  useNavVisibility: () => ({
    navHidden: { value: 0 },
    setNavVisible: jest.fn(),
  }),
  useOptionalNavVisibility: () => ({
    navHidden: { value: 0 },
    setNavVisible: jest.fn(),
  }),
}))

jest.mock('../../api/locations', () => ({
  locationsApi: {
    getGovernorates: jest.fn().mockResolvedValue([
      { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
      { id: 2, nameAr: 'شمال الباطنة', nameEn: 'North Al Batinah' },
    ]),
  },
}))

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
  },
  useLocalSearchParams: () => ({}),
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
  }),
  usePathname: () => '/equipment/browse',
  useFocusEffect: (cb: () => void) => {
    require('react').useEffect(cb, [cb])
  },
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

/** The card's facts are read out as one label, so its texts are hidden from screen readers. */
const HIDDEN = { includeHiddenElements: true }

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('equipment browse', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseEquipmentInfinite.mockReturnValue({
      data: { pages: [{ items: equipment }] },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    })
  })

  it("draws each ad with its own equipment's facts", async () => {
    await render(<EquipmentBrowseScreen />, { wrapper: createWrapper() })
    const [sale, rental] = screen.getAllByTestId('listing-card')
    const facts = (card: typeof sale) => within(within(card).getByTestId('card-specs', HIDDEN))

    expect(facts(sale).getByText('3,500 ساعة', HIDDEN)).toBeTruthy()
    expect(facts(rental).getByText('مع مشغّل', HIDDEN)).toBeTruthy()
  })

  it('opens the ad that was pressed', async () => {
    await render(<EquipmentBrowseScreen />, { wrapper: createWrapper() })

    await fireEvent.press(screen.getByRole('button', { name: /^رافعة شوكية تويوتا 3 طن/ }))

    expect(router.push).toHaveBeenCalledTimes(1)
    expect(router.push).toHaveBeenCalledWith('/equipment/eq-2')
  })
})
