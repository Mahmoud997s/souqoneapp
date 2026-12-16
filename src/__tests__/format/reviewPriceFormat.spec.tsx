import fs from 'fs'
import path from 'path'
import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { useCarWizardStore } from '../../store/carWizardStore'
import { useBusWizardStore } from '../../store/busWizardStore'
import { useEquipmentWizardStore } from '../../store/equipmentWizardStore'
import { defaultPartFormData } from '../../store/partWizardStore'
import { CarStep5Review } from '../../components/cars/wizard/CarStep5Review'
import { BusStep6Review } from '../../components/buses/wizard/BusStep6Review'
import { EquipmentStep5Review } from '../../components/equipment/wizard/EquipmentStep5Review'
import { PartStep6Review } from '../../components/parts/wizard/PartStep6Review'

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}))

/**
 * Cleanup plan F2c: the review step of the car, bus, equipment and part wizards writes prices
 * with the one price function (formatNumberWestern / formatPriceAmount), not its own
 * toLocaleString call. The text the seller sees stays the same.
 */
const ROOT = path.resolve(__dirname, '../../..')
const FILES = [
  'src/components/buses/wizard/BusStep6Review.tsx',
  'src/components/cars/wizard/CarStep5Review.tsx',
  'src/components/equipment/wizard/EquipmentStep5Review.tsx',
  'src/components/parts/wizard/PartStep6Review.tsx',
]
const PRICE_TO_LOCALE = /(price|Price|contractMonthly)\)\.toLocaleString/

describe('wizard review prices use the one price function (F2c)', () => {
  it.each(FILES)('%s formats no price with its own toLocaleString', (rel) => {
    expect(fs.readFileSync(path.join(ROOT, rel), 'utf8')).not.toMatch(PRICE_TO_LOCALE)
  })

  it('car review: sale price and rental prices', async () => {
    await render(
      <CarStep5Review
        formData={{
          ...useCarWizardStore.getState().formData,
          dealType: 'SALE',
          price: '15000',
          features: [],
          images: [],
        }}
        onEditStep={jest.fn()}
      />
    )
    expect(screen.getByText(/15,000/)).toBeTruthy()

    await render(
      <CarStep5Review
        formData={{
          ...useCarWizardStore.getState().formData,
          dealType: 'RENTAL',
          dailyPrice: '120',
          monthlyPrice: '3000',
          features: [],
          images: [],
        }}
        onEditStep={jest.fn()}
      />
    )
    expect(screen.getByText(/^120/)).toBeTruthy()
    expect(screen.getByText(/3,000/)).toBeTruthy()
  })

  it('bus review: sale, rent and contract prices', async () => {
    await render(
      <BusStep6Review
        data={{
          ...useBusWizardStore.getState().data,
          dealType: 'SALE',
          hasContract: false,
          price: '12000',
          features: [],
          images: [],
        }}
        onEditStep={jest.fn()}
      />
    )
    expect(screen.getByText(/12,000/)).toBeTruthy()

    await render(
      <BusStep6Review
        data={{
          ...useBusWizardStore.getState().data,
          dealType: 'RENTAL',
          hasContract: false,
          dailyPrice: '50',
          monthlyPrice: '1200',
          features: [],
          images: [],
        }}
        onEditStep={jest.fn()}
      />
    )
    expect(screen.getByText('50 ر.ع / يوم')).toBeTruthy()
    expect(screen.getByText('1,200 ر.ع / شهر')).toBeTruthy()

    await render(
      <BusStep6Review
        data={{
          ...useBusWizardStore.getState().data,
          dealType: 'SALE',
          hasContract: true,
          price: '30000',
          contractMonthly: '2500',
          features: [],
          images: [],
        }}
        onEditStep={jest.fn()}
      />
    )
    expect(screen.getByText(/30,000/)).toBeTruthy()
    expect(screen.getByText('2,500 ر.ع')).toBeTruthy()
  })

  it('equipment review: sale price and rental prices', async () => {
    await render(
      <EquipmentStep5Review
        formData={{
          ...useEquipmentWizardStore.getState().formData,
          dealType: 'SALE',
          price: '15000',
          features: [],
          images: [],
        }}
        onEditStep={jest.fn()}
      />
    )
    expect(screen.getByText(/15,000/)).toBeTruthy()

    await render(
      <EquipmentStep5Review
        formData={{
          ...useEquipmentWizardStore.getState().formData,
          dealType: 'RENTAL',
          dailyPrice: '90',
          monthlyPrice: '2000',
          features: [],
          images: [],
        }}
        onEditStep={jest.fn()}
      />
    )
    expect(screen.getByText(/^90/)).toBeTruthy()
    expect(screen.getByText(/2,000/)).toBeTruthy()
  })

  it('part review: price', async () => {
    await render(
      <PartStep6Review
        formData={{
          ...defaultPartFormData,
          dealType: 'SALE',
          price: 4500,
          compatibleVehicleTypes: [],
          compatibleMakes: [],
          compatibleModels: [],
          images: [],
        }}
        onEditStep={jest.fn()}
        brands={[]}
      />
    )
    expect(screen.getByText(/4,500/)).toBeTruthy()
  })
})
