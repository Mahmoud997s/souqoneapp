import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { PROFILE_PHONE_REQUIRED_MESSAGE } from '../../utils/profilePhoneGuard'
import { ProfilePhoneGuardView } from './ProfilePhoneGuardView'

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))

describe('ProfilePhoneGuardView', () => {
  beforeEach(() => jest.clearAllMocks())

  it('says why a phone number is needed, under the form’s own title', async () => {
    await render(<ProfilePhoneGuardView title="إضافة إعلان سيارة" />)

    expect(screen.getAllByText('إضافة إعلان سيارة')).toHaveLength(1)
    expect(screen.getByText('أضف رقم هاتفك الأول')).toBeTruthy()
    expect(
      screen.getByText(`${PROFILE_PHONE_REQUIRED_MESSAGE}. يظهر رقمك للمشتري فقط عند ضغطه على اتصال أو واتساب.`),
    ).toBeTruthy()
  })

  it('leads to the profile’s form to add the number', async () => {
    await render(<ProfilePhoneGuardView />)

    await fireEvent.press(screen.getByTestId('guard-add-phone-btn'))

    expect(router.push).toHaveBeenCalledWith('/profile/edit-profile')
  })

  it.each(['رجوع', 'الرجوع'])('goes back the way it was told to from «%s»', async (label) => {
    const onBack = jest.fn()
    await render(<ProfilePhoneGuardView onBack={onBack} />)

    await fireEvent.press(screen.getByLabelText(label))

    expect(onBack).toHaveBeenCalledTimes(1)
    expect(router.back).not.toHaveBeenCalled()
  })

  it('goes back a page when it was told nothing', async () => {
    await render(<ProfilePhoneGuardView />)

    await fireEvent.press(screen.getByTestId('guard-back-btn'))

    expect(router.back).toHaveBeenCalledTimes(1)
  })
})
