import React from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react-native'
import { router } from 'expo-router'

const mockMutate = jest.fn()
let mockMyOperatorsState: { data: any[] | undefined; isLoading: boolean } = {
  data: [],
  isLoading: false,
}

const mockFeatures = { JOBS_ENABLED: false }
jest.mock('../constants/features', () => ({
  get FEATURES() {
    return mockFeatures
  },
}))

jest.mock('expo-router', () => require('./helpers/mockExpoRouter').createExpoRouterMock({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
  useFocusEffect: jest.fn(),
  Stack: { Screen: () => null },
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

jest.mock('../store/authStore', () => ({
  useAuthStore: () => ({
    user: { id: 'user-42', displayName: 'سالم', phone: '91234567' },
    logout: jest.fn(),
  }),
}))

jest.mock('../hooks/useEquipment', () => ({
  useMyOperators: () => mockMyOperatorsState,
  useCreateOperator: () => ({
    mutate: mockMutate,
    isPending: false,
  }),
}))

jest.mock('../hooks/useProfilePhoneGuard', () => ({
  useProfilePhoneGuard: () => ({ hasPhone: true }),
}))

jest.mock('../store/operatorWizardStore', () => ({
  useOperatorWizardStore: () => ({
    currentStep: 3,
    formData: {
      title: 'مشغل حفار',
      equipmentTypes: ['حفار'],
      specializations: ['حفر'],
      certifications: [],
      governorateId: '1',
      wilayaId: '2',
      phone: '91234567',
    },
    errors: {},
    setStep: jest.fn(),
    nextStep: jest.fn(),
    prevStep: jest.fn(),
    setFormField: jest.fn(),
    setFormData: jest.fn(),
    clearFieldError: jest.fn(),
    setErrors: jest.fn(),
    validateStep: () => true,
    resetDraft: jest.fn(),
  }),
}))

jest.mock('../hooks/useOperatorFormLogic', () => ({
  useOperatorFormLogic: () => ({}),
}))

jest.mock('../utils/operator-payload', () => ({
  buildOperatorPayload: (d: unknown) => d,
}))

jest.mock('../components/operators/OperatorRoleStep', () => ({
  OperatorRoleStep: () => null,
}))
jest.mock('../components/operators/OperatorEquipCertsStep', () => ({
  OperatorEquipCertsStep: () => null,
}))
jest.mock('../components/operators/OperatorRatesLocationStep', () => {
  const { View } = require('react-native')
  return { OperatorRatesLocationStep: () => <View testID="operator-step-3" /> }
})

import AddOperatorScreen from '../../app/equipment/operators/add'

describe('D-341: Operator add redirect fix', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockMyOperatorsState = { data: [], isLoading: false }
  })

  it('keeps AddOperatorScreen on PublishSuccessView after createMutation invalidates my-operators and routes primary CTA to created operator', async () => {
    mockMutate.mockImplementation((_payload, callbacks) => {
      callbacks.onSuccess({ data: { id: 'op-created-77' } })
    })

    const { rerender } = await render(<AddOperatorScreen />)
    const submitBtn = screen.getByText('نشر بطاقتي في الدليل')
    await act(async () => {
      fireEvent.press(submitBtn)
    })

    // Simulate ['my-operators'] invalidation refetch returning the newly created operator
    mockMyOperatorsState = { data: [{ id: 'op-created-77' }], isLoading: false }
    rerender(<AddOperatorScreen />)

    expect(router.replace).not.toHaveBeenCalledWith('/equipment/operators/edit/op-created-77')
    const primaryBtn = screen.getByTestId('publish-success-primary-btn')
    expect(primaryBtn).toBeTruthy()
    expect(screen.getByText('عرض بطاقتي')).toBeTruthy()

    await act(async () => {
      fireEvent.press(primaryBtn)
    })
    expect(router.replace).toHaveBeenCalledWith('/equipment/operators/op-created-77')
  })
})
