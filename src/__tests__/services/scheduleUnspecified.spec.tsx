import React from 'react'
import { render, fireEvent, act } from '@testing-library/react-native'
import { ServiceStep4Schedule } from '../../components/services/wizard/ServiceStep4Schedule'
import { ServiceStep6Review } from '../../components/services/wizard/ServiceStep6Review'
import { getCardModel } from '../../components/cards/model/cardModel'
import { defaultServiceFormData } from '../../store/serviceWizardStore'
import { WORKING_DAYS_AR } from '../../constants/services'
import { mapServiceToCard } from '../../utils/mappers'

// Mocks
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
}))

jest.mock('expo-image', () => ({
  Image: () => null,
}))

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
}))

jest.mock('react-native-modal-datetime-picker', () => {
  return function MockDateTimePicker() {
    return null
  }
})

describe('Services Schedule Unspecified Behavior (Decision d6, D-233)', () => {
  describe('ServiceStep4Schedule', () => {
    it('renders optional title and clear explanatory copy that days and hours are independent and optional', async () => {
      const onUpdateField = jest.fn()
      const { getByText, getByTestId } = await render(
        <ServiceStep4Schedule
          formData={{ ...defaultServiceFormData, workingDays: [] }}
          errors={{}}
          onUpdateField={onUpdateField}
        />
      )

      expect(getByText('أيام العمل (اختياري)')).toBeTruthy()
      expect(
        getByText(/أيام وساعات العمل اختيارية ومستقلة — حدد الأيام أو اتركها فارغة لتعني 'غير محدد'/)
      ).toBeTruthy()
      expect(getByText('أوقات وساعات العمل (اختياري)')).toBeTruthy()
      expect(
        getByText(/ساعات العمل اختيارية ومستقلة عن الأيام — حدد توقيت البدء والانتهاء أو اتركهما فارغين/)
      ).toBeTruthy()
      expect(getByTestId('unspecified-days-notice')).toBeTruthy()
      expect(
        getByText(/أيام وساعات العمل اختيارية ومستقلة — ترك الأيام فارغة يعني "غير محدد" للمشتري/)
      ).toBeTruthy()
    })

    it('allows clearing preset to empty so user can leave schedule unspecified', async () => {
      const onUpdateField = jest.fn()
      const { getByTestId } = await render(
        <ServiceStep4Schedule
          formData={{
            ...defaultServiceFormData,
            workingDays: [...WORKING_DAYS_AR],
          }}
          errors={{}}
          onUpdateField={onUpdateField}
        />
      )

      const clearBtn = getByTestId('clear-all-days')
      expect(clearBtn).toBeTruthy()
      await act(async () => {
        fireEvent.press(clearBtn)
      })
      expect(onUpdateField).toHaveBeenCalledWith('workingDays', [])
    })
  })

  describe('ServiceStep6Review', () => {
    it('displays "غير محدد" for days and hours when schedule is left empty', async () => {
      const { getByTestId } = await render(
        <ServiceStep6Review
          formData={{
            ...defaultServiceFormData,
            workingDays: [],
            workingHoursOpen: '',
            workingHoursClose: '',
          }}
          onEditStep={jest.fn()}
        />
      )

      const daysValue = getByTestId('review-working-days')
      const hoursValue = getByTestId('review-working-hours')

      expect(daysValue.props.children).toBe('غير محدد')
      expect(hoursValue.props.children).toBe('غير محدد')
    })

    it('displays formatted days and hours when schedule is specified', async () => {
      const { getByTestId } = await render(
        <ServiceStep6Review
          formData={{
            ...defaultServiceFormData,
            workingDays: ['السبت', 'الأحد'],
            workingHoursOpen: '08:00',
            workingHoursClose: '17:00',
          }}
          onEditStep={jest.fn()}
        />
      )

      const daysValue = getByTestId('review-working-days')
      const hoursValue = getByTestId('review-working-hours')

      expect(daysValue.props.children).toBe('السبت، الأحد')
      expect(hoursValue.props.children).toContain('08:00 ص')
      expect(hoursValue.props.children).toContain('05:00 م')
    })

    it('displays formatted hours and "غير محدد" for days when user selects hours only (D-233)', async () => {
      const { getByTestId } = await render(
        <ServiceStep6Review
          formData={{
            ...defaultServiceFormData,
            workingDays: [],
            workingHoursOpen: '08:00',
            workingHoursClose: '17:00',
          }}
          onEditStep={jest.fn()}
        />
      )

      const daysValue = getByTestId('review-working-days')
      const hoursValue = getByTestId('review-working-hours')

      expect(daysValue.props.children).toBe('غير محدد')
      expect(hoursValue.props.children).toContain('08:00 ص')
      expect(hoursValue.props.children).toContain('05:00 م')
    })
  })

  it.each([
    ['no hours and no days', { workingHoursOpen: null, workingHoursClose: null, workingDays: [] }],
    ['hours with no days', { workingHoursOpen: '08:00', workingHoursClose: '18:00', workingDays: [] }],
  ])('the card does not say that a service with %s is open', (_case, schedule) => {
    expect(getCardModel(mapServiceToCard({ id: 'srv-1', ...schedule })).mark).toBeNull()
  })
})
