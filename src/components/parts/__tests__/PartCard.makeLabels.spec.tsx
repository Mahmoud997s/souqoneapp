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
    <PartCard item={{ ...baseItem, compatibleMakes }} onPress={jest.fn()} fullWidth showChips maxChips={6} />,
    { wrapper }
  )

describe('PartCard make labels', () => {
  beforeEach(() => {
    mockBrands = [
      { id: 'cm9x7k2a0001', name: 'Subaru', nameAr: 'سوبارو', slug: 'subaru' },
    ]
  })

  it('shows the Arabic name for an API brand id', async () => {
    await renderCard(['cm9x7k2a0001'])
    expect(screen.getByText('سوبارو')).toBeTruthy()
  })

  it('never shows a raw id that is not in any catalog', async () => {
    await renderCard(['cm9x7k2a9999', 'toyota'])
    expect(screen.getByText('تويوتا')).toBeTruthy()
    expect(screen.queryByText(/cm9x7k2a9999/)).toBeNull()
  })

  it('shows the all-makes label', async () => {
    await renderCard(['all'])
    expect(screen.getByText('متوافق مع الجميع')).toBeTruthy()
  })
})
