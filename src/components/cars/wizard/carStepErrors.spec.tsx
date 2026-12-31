import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { CarStep3Details } from './CarStep3Details'
import { CarStep4Location } from './CarStep4Location'
import { useCarWizardStore } from '../../../store/carWizardStore'
import type { CarFormData } from '../../../types/carForm.types'

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons', MaterialCommunityIcons: 'MaterialCommunityIcons' }))
jest.mock('expo-blur', () => ({ BlurView: ({ children }: { children: React.ReactNode }) => <>{children}</> }))
jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' } }))
jest.mock('../../ui/GovernorateWilayaSelect', () => ({ GovernorateWilayaSelect: () => null }))
jest.mock('../../ui/MapLocationPicker', () => ({ MapLocationPicker: () => null }))
jest.mock('../../../api/cars', () => ({
  carsApi: {
    getBrands: jest.fn().mockResolvedValue([]),
    getModels: jest.fn().mockResolvedValue([]),
    getTrims: jest.fn().mockResolvedValue([]),
  },
}))

const rental = (): CarFormData => ({ ...useCarWizardStore.getState().formData, dealType: 'RENTAL' })
const errorsFor = (fields: string[]) => Object.fromEntries(fields.map((field) => [field, `خطأ ${field}`]))
const noop = () => {}

// "Next" stays put on a field the validator rejects, so the screen has to say which one.
describe('car steps show what stops the next button', () => {
  it('under the engine and body numbers', async () => {
    const fields = ['horsepower', 'doors', 'seats']
    await render(
      <CarStep3Details
        formData={rental()}
        errors={errorsFor(fields)}
        customFeatureInput=""
        onChangeCustomFeatureInput={noop}
        onToggleFeature={noop}
        onAddCustomFeature={noop}
        onRemoveFeature={noop}
        onUpdateField={noop}
      />,
    )

    for (const field of fields) expect(screen.getByText(`خطأ ${field}`)).toBeTruthy()
  })

  it('under the rental terms', async () => {
    const fields = ['minRentalDays', 'depositAmount', 'kmLimitPerDay', 'cancellationPolicy']
    await render(
      <CarStep4Location formData={rental()} errors={errorsFor(fields)} onUpdateField={noop} onLocationChange={noop} />,
    )

    for (const field of fields) expect(screen.getByText(`خطأ ${field}`)).toBeTruthy()
  })
})
