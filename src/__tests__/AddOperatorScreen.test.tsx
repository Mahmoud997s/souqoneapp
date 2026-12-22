import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { useMyOperators, useCreateOperator } from '../hooks/useEquipment'
import { useAuthStore } from '../store/authStore'
import { useOperatorWizardStore } from '../store/operatorWizardStore'
import AddOperatorScreen from '../../app/equipment/operators/add'

// Mock dependencies
jest.mock('expo-router', () => require('./helpers/mockExpoRouter').createExpoRouterMock({
  router: {
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
  },
  Stack: {
    Screen: () => null,
  },
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}))

jest.mock('../hooks/useEquipment', () => ({
  useMyOperators: jest.fn(),
  useCreateOperator: jest.fn(),
}))

jest.mock('../store/authStore', () => ({
  useAuthStore: jest.fn(),
}))

jest.mock('../store/operatorWizardStore', () => ({
  useOperatorWizardStore: jest.fn(),
}))

jest.mock('../hooks/useOperatorFormLogic', () => ({
  useOperatorFormLogic: () => ({}),
}))

jest.mock('../components/operators/OperatorRoleStep', () => ({
  OperatorRoleStep: () => null,
}))
jest.mock('../components/operators/OperatorEquipCertsStep', () => ({
  OperatorEquipCertsStep: () => null,
}))
jest.mock('../components/operators/OperatorRatesLocationStep', () => ({
  OperatorRatesLocationStep: () => null,
}))
jest.mock('../components/ui/Stepper', () => ({
  Stepper: () => null,
}))
jest.mock('../components/ui/AppHeader', () => ({
  AppHeader: () => null,
}))
jest.mock('../components/ui/AppButton', () => ({
  AppButton: () => null,
}))

describe('AddOperatorScreen Safety Net', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    const mockUser = { id: 'user1', phone: '+96891234567' }
    ;(useAuthStore as unknown as jest.Mock).mockReturnValue({ user: mockUser })
    ;(useAuthStore as any).getState = jest.fn().mockReturnValue({ user: mockUser })
    ;(useCreateOperator as jest.Mock).mockReturnValue({ mutate: jest.fn(), isPending: false })
    ;(useOperatorWizardStore as unknown as jest.Mock).mockReturnValue({
      currentStep: 1,
      formData: {},
      errors: {},
      nextStep: jest.fn(),
      prevStep: jest.fn(),
      setFormField: jest.fn(),
      setFormData: jest.fn(),
      clearFieldError: jest.fn(),
      validateStep: jest.fn(),
      resetDraft: jest.fn(),
    })
  })

  it('redirects to edit screen if user already has an operator profile', async () => {
    // Mock existing operator
    ;(useMyOperators as jest.Mock).mockReturnValue({
      data: [{ id: 'op_existing_123' }],
      isLoading: false,
    })

    await render(<AddOperatorScreen />)

    // Should call router.replace with edit route
    expect(router.replace).toHaveBeenCalledWith('/equipment/operators/edit/op_existing_123')

    // Should NOT render the step title "البيانات المهنية والتخصص" since it guards with a blank view
    expect(screen.queryByText(/البيانات المهنية والتخصص/)).toBeNull()
    expect(screen.queryByText(/إضافة بطاقة مهنية/)).toBeNull()
  })

  it('renders the add screen normally if user has no operator profiles', async () => {
    // Mock no existing operator
    ;(useMyOperators as jest.Mock).mockReturnValue({
      data: [],
      isLoading: false,
    })

    await render(<AddOperatorScreen />)

    // Should NOT call router.replace
    expect(router.replace).not.toHaveBeenCalled()

    // Should render step 1 (Draft banner is part of the main screen)
    expect(screen.getByText(/مسح والبدء من جديد/)).toBeTruthy()
  })
})
