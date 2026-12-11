import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PartCard } from '../PartCard'

let mockBrands: Array<{ id: string; name: string; nameAr: string | null; slug: string }> = []

jest.mock('../../../hooks/useCars', () => ({
  useBrands: () => ({ data: mockBrands }),
}))
jest.mock('expo-image', () => ({
  Image: () => <></>,
}))
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))
jest.mock('../../../api/favorites', () => ({
  favoritesApi: { add: jest.fn() },
}))

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

const baseItem = {
  id: 'part-1',
  title: 'سفايف أصلية',
  price: 45,
  images: [],
  partCategory: 'BRAKES',
  condition: 'NEW',
}

const renderCard = (compatibleMakes: string[]) =>
  render(
    <PartCard item={{ ...baseItem, compatibleMakes } as never} onPress={jest.fn()} fullWidth maxChips={6} />,
    { wrapper }
  )

// Stage 4 (Mahmoud's pick, Dec 11): the parts pill row is original/commercial, category, part number,
// vehicle type. The fitting makes moved off the card; their labels are still worked out by
// resolveMakes for the review step and the detail page. The card must never show a raw make id.
describe('PartCard make labels', () => {
  beforeEach(() => {
    mockBrands = [
      { id: 'cm9x7k2a0001', name: 'Subaru', nameAr: 'سوبارو', slug: 'subaru' },
    ]
  })

  it('no longer shows the fitting makes on the card', async () => {
    await renderCard(['cm9x7k2a0001', 'toyota'])
    expect(screen.queryByText(/سوبارو/)).toBeNull()
    expect(screen.queryByText(/تويوتا/)).toBeNull()
  })

  it('never shows a raw id that is not in any catalog', async () => {
    await renderCard(['cm9x7k2a9999', 'toyota'])
    expect(screen.queryByText(/cm9x7k2a9999/)).toBeNull()
  })

  it('does not show the all-makes label on the card', async () => {
    await renderCard(['all'])
    expect(screen.queryByText('متوافق مع الجميع')).toBeNull()
  })
})
