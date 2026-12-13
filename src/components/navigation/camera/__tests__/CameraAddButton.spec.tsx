import React from 'react'
import { StyleSheet } from 'react-native'
import { render, fireEvent } from '@testing-library/react-native'
import * as Haptics from 'expo-haptics'
import { CameraAddButton } from '../CameraAddButton'
import { useAppReducedMotion } from '../../../../utils/listing-detail/useAppReducedMotion'

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
}))

jest.mock('expo-image', () => {
  const React = require('react')
  const { View } = require('react-native')
  return { Image: (props: any) => React.createElement(View, { testID: 'camera-picture-image', ...props }) }
})

jest.mock('react-native-svg', () => {
  const React = require('react')
  const { View } = require('react-native')
  const Svg = (props: any) => React.createElement(View, { testID: 'camera-drawing-svg', ...props })
  const Path = (props: any) => React.createElement(View, { testID: 'camera-drawing-path', ...props })
  return { __esModule: true, default: Svg, Svg, Path }
})

jest.mock('../../../../utils/listing-detail/useAppReducedMotion', () => ({
  useAppReducedMotion: jest.fn(() => false),
}))

const reducedMotion = useAppReducedMotion as jest.Mock

function renderButton(animate: boolean, onPress = jest.fn()) {
  return render(<CameraAddButton testID="fab" label="أضف إعلان" animate={animate} onPress={onPress} />)
}

describe('CameraAddButton (smart home bar, plan 6.5)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    reducedMotion.mockReturnValue(false)
  })

  it('shows the camera picture and the "أضف إعلان" label, read out as a button', async () => {
    const r = await renderButton(true)
    expect(r.getByText('أضف إعلان')).toBeTruthy()
    expect(r.getByTestId('fab-picture')).toBeTruthy()
    const button = r.getByTestId('fab')
    expect(button.props.accessibilityRole).toBe('button')
    expect(button.props.accessibilityLabel).toBe('أضف إعلان')
  })

  it('draws the six camera strokes while it may animate', async () => {
    const r = await renderButton(true)
    expect(r.getByTestId('fab-drawing')).toBeTruthy()
    expect(r.getAllByTestId('camera-drawing-path')).toHaveLength(6)
  })

  it('shows the picture still when the bar is off screen or the app is in the background', async () => {
    const r = await renderButton(false)
    expect(r.queryByTestId('fab-drawing')).toBeNull()
    expect(r.getByTestId('fab-picture')).toBeTruthy()
  })

  it('shows the picture still when the phone asks for reduced motion', async () => {
    reducedMotion.mockReturnValue(true)
    const r = await renderButton(true)
    expect(r.queryByTestId('fab-drawing')).toBeNull()
    expect(r.getByTestId('fab-picture')).toBeTruthy()
  })

  it('taps lightly and runs the add flow when pressed', async () => {
    const onPress = jest.fn()
    const r = await renderButton(true, onPress)
    await fireEvent.press(r.getByTestId('fab'))
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light')
  })

  it('sizes the camera as the prototype: 48 by 34, lifted 10 above its 48 by 26 slot', async () => {
    const r = await renderButton(false)
    const style = StyleSheet.flatten(r.getByTestId('fab-picture').props.style)
    expect(style).toMatchObject({ position: 'absolute', width: 48, height: 34, bottom: 10 })
    const label = StyleSheet.flatten(r.getByText('أضف إعلان').props.style)
    expect(label).toMatchObject({ fontFamily: 'Almarai_800ExtraBold', fontSize: 11, lineHeight: 15 })
  })
})
