import { render, cleanup } from '@testing-library/react-native'
import { BusesHowItWorks } from '../components/buses/landing/BusesHowItWorks'
import { HowItWorks as CarsHowItWorks } from '../components/cars/HowItWorks'
import { EquipmentHowItWorks } from '../components/equipment/EquipmentHowItWorks'
import { PartsHowItWorks } from '../components/parts/PartsHowItWorks'
import { ServicesHowItWorks } from '../components/services/ServicesHowItWorks'

describe('D-423 Brand Name — سوق ون across all five HowItWorks sections', () => {
  afterEach(() => {
    cleanup()
  })

  const cases = [
    { name: 'BusesHowItWorks', Component: BusesHowItWorks, expected: 'كيف تستخدم سوق ون للحافلات؟' },
    { name: 'CarsHowItWorks', Component: CarsHowItWorks, expected: 'كيف تستخدم سوق ون للسيارات؟' },
    { name: 'EquipmentHowItWorks', Component: EquipmentHowItWorks, expected: 'كيف تستخدم سوق ون للمعدات؟' },
    { name: 'PartsHowItWorks', Component: PartsHowItWorks, expected: 'كيف تستخدم سوق ون لقطع الغيار؟' },
    { name: 'ServicesHowItWorks', Component: ServicesHowItWorks, expected: 'كيف تستخدم سوق ون للخدمات؟' },
  ] as const

  it.each(cases)('$name renders title with "سوق ون" and without wrong spelling', async ({ Component, expected }) => {
    const { getByText, queryByText } = await render(<Component />)

    expect(getByText(expected)).toBeTruthy()
    expect(getByText(/سوق ون/)).toBeTruthy()
    expect(queryByText(/سوق\s*وان/)).toBeNull()
  })
})
