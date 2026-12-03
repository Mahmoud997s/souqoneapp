import React from 'react'
import { StyleSheet } from 'react-native'
import { cleanup, fireEvent, render } from '@testing-library/react-native'
import { AppInput } from '../components/ui/AppInput'
import { Colors } from '../constants/colors'

describe('D-419 Item 1: AppInput opt-in notched label mode', () => {
  afterEach(async () => {
    await cleanup()
  })

  it('keeps default AppInput rendering the classic stacked label with NO notched label sibling', async () => {
    const screen = await render(
      <AppInput
        testID="classic-field"
        label="العنوان"
        placeholder="أدخل العنوان"
        value=""
        onChangeText={jest.fn()}
      />
    )

    expect(screen.getByText('العنوان')).toBeTruthy()
    expect(screen.queryByTestId('classic-field-notched-label')).toBeNull()
    const flatLabel = StyleSheet.flatten(screen.getByText('العنوان').props.style)
    expect(flatLabel.position).toBeUndefined()
  })

  it('renders the label as an absolutely positioned sibling on the logical start side in notched mode', async () => {
    const screen = await render(
      <AppInput
        testID="notched-field"
        label="البريد الإلكتروني"
        labelStyle="notched"
        labelBackground={Colors.surfaceAlt}
        placeholder="أدخل بريدك الإلكتروني"
        value=""
        onChangeText={jest.fn()}
      />
    )

    const notchedLabel = screen.getByTestId('notched-field-notched-label')
    expect(notchedLabel.props.children).toBe('البريد الإلكتروني')
    const flatLabel = StyleSheet.flatten(notchedLabel.props.style)
    expect(flatLabel.position).toBe('absolute')
    expect(flatLabel.top).toBe(-9)
    expect(flatLabel.start).toBeDefined()
    expect(flatLabel.left).toBeUndefined()
    expect(flatLabel.right).toBeUndefined()
    expect(flatLabel.backgroundColor).toBe(Colors.surfaceAlt)
    expect(flatLabel.color).toBe(Colors.primaryStrong)

    const input = screen.getByTestId('notched-field')
    const flatInput = StyleSheet.flatten(input.props.style)
    expect(flatInput.lineHeight).toBe(32)
    expect(flatInput.fontSize).toBe(14)
  })

  it('switches notched label to error color and announces inline error with accessibilityRole alert', async () => {
    const onEyePress = jest.fn()
    const screen = await render(
      <AppInput
        testID="pw-field"
        label="كلمة المرور"
        labelStyle="notched"
        iconLeft="eye-off"
        onIconLeftPress={onEyePress}
        iconLeftAccessibilityLabel="إظهار كلمة المرور"
        error="يرجى إدخال كلمة المرور."
        value=""
        onChangeText={jest.fn()}
      />
    )

    const notchedLabel = screen.getByTestId('pw-field-notched-label')
    expect(StyleSheet.flatten(notchedLabel.props.style).color).toBe(Colors.error)

    const errNode = screen.getByTestId('pw-field-error')
    expect(errNode.props.accessibilityRole).toBe('alert')
    expect(errNode.props.children).toBe('يرجى إدخال كلمة المرور.')

    const eyeBtn = screen.getByLabelText('إظهار كلمة المرور')
    await fireEvent.press(eyeBtn)
    expect(onEyePress).toHaveBeenCalledTimes(1)
  })
})
