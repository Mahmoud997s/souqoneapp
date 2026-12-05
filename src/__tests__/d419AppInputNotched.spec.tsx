import { StyleSheet } from 'react-native'
import { cleanup, fireEvent, render } from '@testing-library/react-native'
import { AppInput } from '../components/ui/AppInput'
import { Colors } from '../constants/colors'

jest.mock('@expo/vector-icons', () => {
  const ReactMock = require('react')
  const { View: RNView } = require('react-native')
  return {
    Ionicons: (props: { name: string; size?: number; color?: string }) =>
      ReactMock.createElement(RNView, {
        testID: `ionicon-${props.name}`,
        iconName: props.name,
        size: props.size,
        color: props.color,
      }),
  }
})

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
    // D-440: single-line notched inputs on iOS carry no oversized lineHeight (text centers natively)
    expect(flatInput.lineHeight).toBeUndefined()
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

    const errFlat = StyleSheet.flatten(errNode.props.style)
    expect(errFlat.fontSize).toBe(12)
    expect(errFlat.textAlign).toBe('left')
  })

  it('(D-419f Finding 1) preserves default iconRight color (Colors.textMuted) on focus/error and default errorTxt style (11.5 / 16 / no textAlign)', async () => {
    const focusedScreen = await render(
      <AppInput
        testID="classic-focus"
        label="البريد"
        iconRight="mail-outline"
        value=""
        onChangeText={jest.fn()}
      />
    )
    await fireEvent(focusedScreen.getByTestId('classic-focus'), 'focus')
    expect(focusedScreen.getByTestId('ionicon-mail-outline').props.color).toBe(Colors.textMuted)
    await cleanup()

    const errorScreen = await render(
      <AppInput
        testID="classic-error"
        label="البريد"
        iconRight="mail-outline"
        error="خطأ اختباري"
        value=""
        onChangeText={jest.fn()}
      />
    )
    expect(errorScreen.getByTestId('ionicon-mail-outline').props.color).toBe(Colors.textMuted)
    await fireEvent(errorScreen.getByTestId('classic-error'), 'focus')
    expect(errorScreen.getByTestId('ionicon-mail-outline').props.color).toBe(Colors.textMuted)

    const errFlat = StyleSheet.flatten(errorScreen.getByTestId('classic-error-error').props.style)
    expect(errFlat.fontSize).toBe(11.5)
    expect(errFlat.lineHeight).toBe(16)
    expect(errFlat.writingDirection).toBe('rtl')
    expect(errFlat.textAlign).toBeUndefined()
  })

  it('(D-419f Finding 1) applies state-based iconRight color only in notched mode', async () => {
    const screen = await render(
      <AppInput
        testID="notched-focus"
        label="البريد"
        labelStyle="notched"
        iconRight="mail-outline"
        value=""
        onChangeText={jest.fn()}
      />
    )
    expect(screen.getByTestId('ionicon-mail-outline').props.color).toBe(Colors.textMuted)
    await fireEvent(screen.getByTestId('notched-focus'), 'focus')
    expect(screen.getByTestId('ionicon-mail-outline').props.color).toBe(Colors.primaryStrong)

    await screen.rerender(
      <AppInput
        testID="notched-focus"
        label="البريد"
        labelStyle="notched"
        iconRight="mail-outline"
        error="خطأ"
        value=""
        onChangeText={jest.fn()}
      />
    )
    expect(screen.getByTestId('ionicon-mail-outline').props.color).toBe(Colors.error)
  })

  it('(D-420 Item 1) keeps notched wrap backgroundColor equal to labelBackground in rest, focus, error, and custom bg', async () => {
    const screen = await render(
      <AppInput
        testID="notch-cut"
        label="البريد الإلكتروني"
        labelStyle="notched"
        value=""
        onChangeText={jest.fn()}
      />
    )

    const wrapRest = StyleSheet.flatten(screen.getByTestId('notch-cut-wrap').props.style)
    const labelRest = StyleSheet.flatten(screen.getByTestId('notch-cut-notched-label').props.style)
    expect(wrapRest.backgroundColor).toBe(Colors.surfaceAlt)
    expect(labelRest.backgroundColor).toBe(Colors.surfaceAlt)
    expect(wrapRest.backgroundColor).toBe(labelRest.backgroundColor)

    await fireEvent(screen.getByTestId('notch-cut'), 'focus')
    const wrapFocused = StyleSheet.flatten(screen.getByTestId('notch-cut-wrap').props.style)
    expect(wrapFocused.backgroundColor).toBe(Colors.surfaceAlt)
    expect(wrapFocused.borderColor).toBe(Colors.primary)

    await screen.rerender(
      <AppInput
        testID="notch-cut"
        label="البريد الإلكتروني"
        labelStyle="notched"
        labelBackground={Colors.homeBg}
        error="خطأ"
        value=""
        onChangeText={jest.fn()}
      />
    )
    const wrapErr = StyleSheet.flatten(screen.getByTestId('notch-cut-wrap').props.style)
    const labelErr = StyleSheet.flatten(screen.getByTestId('notch-cut-notched-label').props.style)
    expect(wrapErr.backgroundColor).toBe(Colors.homeBg)
    expect(labelErr.backgroundColor).toBe(Colors.homeBg)
    expect(wrapErr.borderColor).toBe(Colors.error)
  })
})
