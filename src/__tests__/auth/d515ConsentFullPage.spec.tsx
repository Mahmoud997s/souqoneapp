import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { OAuthTermsModal } from '../../components/auth/OAuthTermsModal'
import { Colors } from '../../constants/colors'

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children?: React.ReactNode }) => children ?? null,
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

describe('D-515 N15 — OAuthTermsModal full-page consent screen', () => {
  it('renders full-page consent layout with floating top bar, logo disc, plain checkboxes, and pinned 52pt buttons', async () => {
    const onConfirm = jest.fn()
    const onCancel = jest.fn()
    const onCancelHome = jest.fn()

    const view = await render(
      <OAuthTermsModal
        visible
        termsChecked={false}
        termsError=""
        ageChecked={false}
        ageError=""
        submitting={false}
        onToggleTerms={jest.fn()}
        onToggleAge={jest.fn()}
        onConfirm={onConfirm}
        onCancel={onCancel}
        onCancelHome={onCancelHome}
      />
    )

    const modalScreen = view.getByTestId('oauth-terms-modal')
    expect(StyleSheet.flatten(modalScreen.props.style)).toMatchObject({
      flex: 1,
      backgroundColor: Colors.chatHeaderBg,
    })

    expect(view.getByTestId('oauth-terms-top-bar')).toBeTruthy()
    expect(view.getByTestId('oauth-terms-logo')).toBeTruthy()
    expect(view.getByText('سوق ون')).toBeTruthy()
    expect(view.getByText('إكمال إنشاء الحساب')).toBeTruthy()
    expect(view.getByTestId('oauth-terms-checkbox')).toBeTruthy()
    expect(view.getByTestId('oauth-age-checkbox')).toBeTruthy()

    // No help button on Consent screen
    expect(view.queryByText('تواصل مع الدعم')).toBeNull()
    expect(view.queryByText('مركز المساعدة')).toBeNull()

    const confirmBtn = view.getByTestId('oauth-terms-confirm-btn')
    expect(confirmBtn.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true })
    )

    const cancelBtn = view.getByTestId('oauth-terms-cancel')
    expect(StyleSheet.flatten(cancelBtn.props.style)).toMatchObject({
      height: 52,
      borderRadius: 16,
      backgroundColor: Colors.white,
    })

    fireEvent.press(cancelBtn)
    expect(onCancelHome).toHaveBeenCalledTimes(1)
  })
})
