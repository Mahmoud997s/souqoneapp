import React from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { usePreventRemove } from 'expo-router'
import EditProfileScreen from '../../../app/profile/edit-profile'
import { usersApi } from '../../api/users'
import { locationsApi } from '../../api/locations'
import { useAuthStore } from '../../store/authStore'
import type { User } from '../../types/auth.types'

const mockPlaceDraws = jest.fn()

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  usePreventRemove: jest.fn(() => jest.fn()),
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
jest.mock('../../api/users', () => ({ usersApi: { updateProfile: jest.fn() } }))
jest.mock('../../api/locations', () => ({
  locationsApi: { getGovernorates: jest.fn(), getWilayas: jest.fn() },
}))
jest.mock('../../store/toastStore', () => ({
  ...jest.requireActual('../../store/toastStore'),
  toastService: { show: jest.fn(), confirm: jest.fn() },
}))
jest.mock('../../components/ui/ModalToastHost', () => ({ ModalToastHost: () => null }))
jest.mock('../../components/ui/LabeledPickerField', () => {
  const actual = jest.requireActual('../../components/ui/LabeledPickerField')
  return {
    LabeledPickerField: (props: Record<string, unknown>) => {
      mockPlaceDraws()
      return require('react').createElement(actual.LabeledPickerField, props)
    },
  }
})

const account: User = {
  id: 'u-1',
  email: 'salim@example.test',
  username: 'salim',
  displayName: 'سالم',
  phone: '+96891234567',
  bio: 'بيع سيارات',
  role: 'USER',
  isVerified: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  governorateId: 1,
  wilayaId: 10,
  governorateRef: { id: 1, nameAr: 'مسقط' },
  wilayaRef: { id: 10, nameAr: 'السيب' },
}

const type = async (testID: string, value: string) => {
  await fireEvent.changeText(screen.getByTestId(testID), value)
}
const press = async (testID: string) => {
  await fireEvent.press(screen.getByTestId(testID))
}

async function open() {
  await render(<EditProfileScreen />)
  await waitFor(() => expect(locationsApi.getWilayas).toHaveBeenCalled())
}

describe('The edit profile page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({ user: account, isLoggedIn: true, isGuest: false })
    ;(locationsApi.getGovernorates as jest.Mock).mockResolvedValue([
      { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
      { id: 2, nameAr: 'ظفار', nameEn: 'Dhofar' },
    ])
    ;(locationsApi.getWilayas as jest.Mock).mockResolvedValue([{ id: 10, nameAr: 'السيب', nameEn: 'Seeb' }])
    ;(usersApi.updateProfile as jest.Mock).mockResolvedValue({ data: { id: 'u-1' } })
  })

  it('opens with the account, its email locked', async () => {
    await open()
    expect(screen.getByTestId('edit-profile-display-name-input').props.value).toBe('سالم')
    expect(screen.getByTestId('edit-profile-phone-input').props.value).toBe('91234567')
    expect(screen.getByTestId('edit-profile-email-input').props.editable).toBe(false)
    expect(screen.queryByTestId('edit-profile-current-password-input')).toBeNull()
  })

  it('saves only what changed', async () => {
    await open()
    await type('edit-profile-bio-input', 'بيع وتأجير')
    await press('edit-profile-save-btn')
    expect(usersApi.updateProfile).toHaveBeenCalledWith({ bio: 'بيع وتأجير' })
  })

  it('asks for the wilaya of a new governorate instead of dropping the choice', async () => {
    await open()
    await press('gov-picker-btn')
    await fireEvent.press(screen.getByText('ظفار'))
    await press('edit-profile-save-btn')

    expect(screen.getByTestId('wilaya-picker-btn-error').props.children).toBe('اختر الولاية')
    expect(usersApi.updateProfile).not.toHaveBeenCalled()
  })

  it('shows the hidden password field when the server asks for it', async () => {
    ;(usersApi.updateProfile as jest.Mock).mockRejectedValueOnce({
      response: { status: 403, data: { code: 'STEP_UP_REQUIRED', message: 'أدخل كلمة المرور الحالية' } },
    })
    await open()
    await type('edit-profile-phone-input', '92223333')
    await press('edit-profile-save-btn')

    expect(screen.getByTestId('edit-profile-current-password-input').props.secureTextEntry).toBe(true)
    expect(screen.getByText('أدخل كلمة المرور الحالية')).toBeTruthy()
  })

  it('does not draw the place again while the name is typed', async () => {
    await open()
    mockPlaceDraws.mockClear()
    await type('edit-profile-display-name-input', 'سالم البلوشي')
    expect(mockPlaceDraws).not.toHaveBeenCalled()
  })

  it('keeps what was typed when the account is read again, and takes what was not touched', async () => {
    await open()
    await type('edit-profile-display-name-input', 'سالم البلوشي')
    await act(async () => {
      useAuthStore.setState({ user: { ...account, displayName: 'اسم من السيرفر', bio: 'نبذة من السيرفر' } })
    })

    expect(screen.getByTestId('edit-profile-display-name-input').props.value).toBe('سالم البلوشي')
    expect(screen.getByTestId('edit-profile-bio-input').props.value).toBe('نبذة من السيرفر')
    expect((usePreventRemove as jest.Mock).mock.calls.at(-1)?.[0]).toBe(true)
  })

  it.each([
    ['a picture', 'https://cdn.example.test/a.jpg', true],
    ['no picture', undefined, false],
  ])('offers to delete %s only when there is one', async (_case, avatarUrl, offered) => {
    useAuthStore.setState({ user: { ...account, avatarUrl } })
    await open()
    await fireEvent.press(screen.getByLabelText('تغيير الصورة الشخصية'))
    expect(screen.queryByTestId('avatar-option-delete') !== null).toBe(offered)
  })
})
