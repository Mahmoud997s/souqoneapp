import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react-native'
import { AppInput } from '../components/ui/AppInput'

jest.mock('../components/ui/MapLocationPicker', () => ({
  MapLocationPicker: () => <></>,
}))
jest.mock('../components/ui/GovernorateWilayaSelect', () => ({
  GovernorateWilayaSelect: () => <></>,
}))

describe('Phase 13: Numeric Validation & Digit Normalization', () => {
  describe('AppInput component digit handling', () => {
    it('normalizes digits automatically when keyboardType is numeric', async () => {
      const onChangeTextMock = jest.fn()
      await render(
        <AppInput
          placeholder="السعر"
          keyboardType="numeric"
          onChangeText={onChangeTextMock}
        />
      )

      fireEvent.changeText(screen.getByPlaceholderText('السعر'), '٥٠٠')
      expect(onChangeTextMock).toHaveBeenCalledWith('500')
    })

    it('normalizes digits automatically when keyboardType is phone-pad', async () => {
      const onChangeTextMock = jest.fn()
      await render(
        <AppInput
          placeholder="الهاتف"
          keyboardType="phone-pad"
          onChangeText={onChangeTextMock}
        />
      )

      fireEvent.changeText(screen.getByPlaceholderText('الهاتف'), '٩١٢٣٤٥٦٧')
      expect(onChangeTextMock).toHaveBeenCalledWith('91234567')
    })

    it('reads a price typed with Arabic digits and the Arabic decimal separator', async () => {
      const onChangeTextMock = jest.fn()
      await render(<AppInput placeholder="التأمين" keyboardType="decimal-pad" onChangeText={onChangeTextMock} />)

      fireEvent.changeText(screen.getByPlaceholderText('التأمين'), '٢٥٫٥')
      expect(onChangeTextMock).toHaveBeenCalledWith('25.5')
    })

    it('preserves raw text completely untouched when keyboardType is default or unspecified', async () => {
      const onChangeTextMock = jest.fn()
      await render(
        <AppInput
          placeholder="العنوان"
          keyboardType="default"
          onChangeText={onChangeTextMock}
        />
      )

      fireEvent.changeText(screen.getByPlaceholderText('العنوان'), 'كامري ٢٠٢٠ أصلية')
      expect(onChangeTextMock).toHaveBeenCalledWith('كامري ٢٠٢٠ أصلية')
    })
  })
})
