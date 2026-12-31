import React from 'react'
import fs from 'fs'
import { renderCarReview } from './helpers/carReview'
import path from 'path'
import { render, fireEvent } from '@testing-library/react-native'
import { ScrollView } from 'react-native'

jest.mock('expo-blur', () => ({
  BlurView: ({ children }: any) => <>{children}</>,
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

jest.setTimeout(20000)

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}))

jest.mock('../api/buses', () => ({
  busesApi: {
    getManufacturers: jest.fn().mockResolvedValue([]),
    getModels: jest.fn().mockResolvedValue([]),
  },
}))

const ROOT = path.resolve(__dirname, '../..')

describe('D-354: Wizard phone-test fixes', () => {
  it('2. useWizardScrollToTop scrolls ScrollView to y=0 without animation on step change', () => {
    const { useWizardScrollToTop } = require('../hooks/useWizardScrollToTop')
    const scrollToSpy = jest.fn()

    function Harness({ step }: { step: number }) {
      const ref = useWizardScrollToTop(step)
      if (!ref.current) {
        ref.current = { scrollTo: scrollToSpy } as unknown as ScrollView
      }
      return null
    }

    let rendered: any
    rendered = render(<Harness step={1} />)
    return Promise.resolve(rendered).then(async ({ rerender }: any) => {
      scrollToSpy.mockClear()
      await rerender(<Harness step={2} />)
      expect(scrollToSpy).toHaveBeenCalledWith({ y: 0, animated: false })
      scrollToSpy.mockClear()
      await rerender(<Harness step={1} />)
      expect(scrollToSpy).toHaveBeenCalledWith({ y: 0, animated: false })
    })
  })

  it('7. the car review formats CC unit in LTR isolation', async () => {
    const carView = await renderCarReview({ dealType: 'SALE', engineSize: '2.0', horsepower: '200', price: '8000' })
    expect(carView.getByText(/^\u20662\.0 CC\u2069، 200 حصان$/)).toBeTruthy()
  })

  it('9. D-351 unused error-dialog imports are removed from wizard screens', () => {
    const carsSrc = fs.readFileSync(path.join(ROOT, 'src/features/listing-form/pages/AddPage.tsx'), 'utf8')
    expect(carsSrc).not.toMatch(/getPublishRateLimitErrorMessage/)
    expect(carsSrc).not.toMatch(/getMutationErrorMessage/)
  })
})
