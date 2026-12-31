import React from 'react'
import { StyleSheet, Text } from 'react-native'
import fs from 'fs'
import path from 'path'
import { act, fireEvent, render } from '@testing-library/react-native'
import { GlassPickerButton } from '../components/ui/GlassPickerButton'
import { Colors } from '../constants/colors'
import { Radius } from '../constants/radius'
import { TopBarTokens } from '../constants/topBarTokens'

jest.mock('../api/cars', () => ({
  carsApi: {
    getBrands: jest.fn().mockResolvedValue([]),
    getModels: jest.fn().mockResolvedValue([]),
  },
}))

describe('D-371: GlassPickerButton & wizard modal pickers glass skin', () => {
  it('renders TopBarGlassSurface ice-control with Radius.md, handles press, error border, and disabled dimming', async () => {
    const onPress = jest.fn()
    const { getByTestId } = await render(
      <>
        <GlassPickerButton testID="picker-btn" onPress={onPress}>
          <Text>اختر الماركة</Text>
        </GlassPickerButton>
        <GlassPickerButton testID="picker-btn-err" error disabled onPress={onPress}>
          <Text>اختر الماركة</Text>
        </GlassPickerButton>
      </>
    )

    const glass = getByTestId('picker-btn-glass-layers')
    expect(glass).toBeTruthy()

    const btn = getByTestId('picker-btn')
    const baseStyle = StyleSheet.flatten(btn.props.style)
    expect(baseStyle.backgroundColor).toBe(Colors.transparent)
    expect(baseStyle.borderColor).toBe(TopBarTokens.buttonBorderColor)
    expect(baseStyle.borderRadius).toBe(Radius.md)
    expect(baseStyle.minHeight).toBe(48)

    fireEvent.press(btn)
    expect(onPress).toHaveBeenCalledTimes(1)

    const errDisabledStyle = StyleSheet.flatten(getByTestId('picker-btn-err').props.style)
    expect(errDisabledStyle.borderColor).toBe(Colors.error)
    expect(errDisabledStyle.opacity).toBe(0.6)
  })
})
