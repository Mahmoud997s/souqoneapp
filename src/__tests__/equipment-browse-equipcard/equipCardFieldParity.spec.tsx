import React from 'react'
import { configure, render, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { EquipCard } from '../../../src/components/cards/EquipCard'
import { FEATURES } from '../../../src/constants/features'
import { mapEquipmentToCard } from '../../../src/utils/mappers'

// These checks read what the card draws on its photo. VoiceOver skips that part,
// because the card's own label already reads it (plan G6), so look in hidden parts too.
configure({ defaultIncludeHiddenElements: true })

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('EquipCard - Field Parity with old CarCard and Enhancements', () => {
  it('correctly displays the sale equipment fields: price, location, condition, type, make, model, year', async () => {
    const rawBackendSaleEquipment = {
      id: 'eq-sale-1',
      title: 'حفارة كاتربيلر 320D',
      equipmentType: 'EXCAVATOR',
      make: 'Caterpillar',
      model: '320D',
      year: 2021,
      hoursUsed: 3500,
      condition: 'USED',
      price: 25000,
      currency: 'ر.ع.',
      listingType: 'EQUIPMENT_SALE',
      city: 'السيب',
      governorate: 'مسقط',
      isPremium: true,
      images: ['https://img.example.com/eq1.jpg'],
    }

    const mappedItem = mapEquipmentToCard(rawBackendSaleEquipment)

    await render(
      <EquipCard
        item={mappedItem as any}
        onPress={jest.fn()}
        fullWidth
        maxChips={4}
      />,
      { wrapper: createWrapper() }
    )

    // 1. Title is displayed
    expect(screen.getByText('حفارة كاتربيلر 320D')).toBeTruthy()

    // 2. Price is formatted in OMR
    expect(screen.getByText('25,000 ر.ع')).toBeTruthy()

    // 3. Location is formatted
    expect(screen.getByText('مسقط، السيب')).toBeTruthy()

    // 4. Condition badge is displayed
    expect(screen.getByText('مستعملة')).toBeTruthy()

    // 5. Spec pills in the stage 4 order: type, make, model, year. Hours are on the detail page only.
    expect(screen.getByText('حفار')).toBeTruthy()
    expect(screen.getByText('Caterpillar')).toBeTruthy()
    expect(screen.getByText('320D')).toBeTruthy()
    expect(screen.getByText('2021')).toBeTruthy()
    expect(screen.queryByText('3500 س')).toBeNull()

    // 6. Premium badge respects FEATURES.PAYMENTS_ENABLED
    if (FEATURES.PAYMENTS_ENABLED) {
      expect(screen.getByText('مميز')).toBeTruthy()
    } else {
      expect(screen.queryByText('مميز')).toBeNull()
    }
  })

  it('correctly displays the rental equipment fields: daily price with / يوم, rental badge, operator pill', async () => {
    const rawBackendRentEquipment = {
      id: 'eq-rent-1',
      title: 'رافعة شوكية تويوتا 3 طن',
      equipmentType: 'FORKLIFT',
      make: 'Toyota',
      model: '8FD30',
      year: 2023,
      hoursUsed: 400,
      condition: 'LIKE_NEW',
      dailyPrice: 35,
      currency: 'ر.ع.',
      listingType: 'EQUIPMENT_RENT',
      withDriver: true,
      city: 'صحار',
      governorate: 'شمال الباطنة',
      images: ['https://img.example.com/eq2.jpg'],
    }

    const mappedItem = {
      ...mapEquipmentToCard(rawBackendRentEquipment),
      withDriver: true,
    }

    await render(
      <EquipCard
        item={mappedItem as any}
        onPress={jest.fn()}
        fullWidth
        maxChips={4}
      />,
      { wrapper: createWrapper() }
    )

    // 1. Title
    expect(screen.getByText('رافعة شوكية تويوتا 3 طن')).toBeTruthy()

    // 2. Rental Price with period (/ يوم)
    expect(screen.getByText('35 ر.ع / يوم')).toBeTruthy()

    // 3. Rental Badge
    expect(screen.getByText('إيجار')).toBeTruthy()

    // 4. With operator: the one extra glass pill, first in the pill row
    expect(screen.getByText('مع سائق/مشغل')).toBeTruthy()

    // 5. The rent row is type, make, model, year. The condition word and the hours are no longer on the card.
    expect(screen.getByText('Toyota')).toBeTruthy()
    expect(screen.getByText('8FD30')).toBeTruthy()
    expect(screen.getByText('2023')).toBeTruthy()
    expect(screen.queryByText('شبه جديدة')).toBeNull()
    expect(screen.queryByText('400 س')).toBeNull()
  })
})
