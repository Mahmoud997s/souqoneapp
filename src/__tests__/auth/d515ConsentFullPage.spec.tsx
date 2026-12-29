import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { Colors } from '../../constants/colors'
import { useConsent } from '../../features/auth/hooks/useConsent'
import { ConsentPage } from '../../features/auth/pages/ConsentPage'

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children?: React.ReactNode }) => children ?? null,
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

const onConfirm = jest.fn()
const onBack = jest.fn()
const onLeave = jest.fn()

function Page() {
  const consent = useConsent()
  return <ConsentPage consent={consent} submitting={false} onConfirm={onConfirm} onBack={onBack} onLeave={onLeave} />
}

describe('D-515 N15: the full-page consent of a new Google or Apple account', () => {
  it('shows the logo, both boxes and both ways out, and offers to go on only with both boxes ticked', async () => {
    const view = await render(<Page />)

    expect(StyleSheet.flatten(view.getByTestId('oauth-terms-modal').props.style)).toMatchObject({
      flex: 1,
      backgroundColor: Colors.page,
    })
    expect(view.getByTestId('brand-emblem')).toBeTruthy()
    expect(view.getByText('إكمال إنشاء الحساب')).toBeTruthy()
    expect(view.queryByText('تواصل مع الدعم')).toBeNull()

    const confirm = () => view.getByTestId('oauth-terms-confirm-btn').props.accessibilityState
    expect(confirm()).toEqual(expect.objectContaining({ disabled: true }))
    await fireEvent.press(view.getByTestId('oauth-terms-checkbox'))
    expect(confirm()).toEqual(expect.objectContaining({ disabled: true }))
    await fireEvent.press(view.getByTestId('oauth-age-checkbox'))
    expect(confirm()).toEqual(expect.objectContaining({ disabled: false }))

    await fireEvent.press(view.getByTestId('oauth-terms-cancel'))
    expect(onLeave).toHaveBeenCalledTimes(1)
    await fireEvent.press(view.getByLabelText('رجوع'))
    expect(onBack).toHaveBeenCalledTimes(1)
  })
})
