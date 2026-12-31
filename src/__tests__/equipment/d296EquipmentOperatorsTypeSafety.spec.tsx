import React from 'react'
import { render, fireEvent, waitFor } from '@testing-library/react-native'

import EditOperatorScreen from '../../../app/equipment/operators/edit/[id]'
import { useOperatorItem, useUpdateOperator } from '../../hooks/useEquipment'
import { toastService } from '../../store/toastStore'

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
}

let mockSearchId = 'op-edit-1'

jest.mock('expo-router', () => require('../helpers/mockExpoRouter').createExpoRouterMock({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ id: mockSearchId }),
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  },
  Stack: {
    Screen: () => null,
  },
}))

jest.mock('@expo/vector-icons', () => {
  const React = require('react')
  const { Text } = require('react-native')
  return {
    Ionicons: ({ name }: { name: string }) => <Text testID={`icon-${name}`}>{name}</Text>,
    MaterialCommunityIcons: ({ name }: { name: string }) => <Text testID={`mci-${name}`}>{name}</Text>,
  }
})

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

jest.mock('../../hooks/useEquipment', () => ({
  useOperatorItem: jest.fn(),
  useUpdateOperator: jest.fn(),
}))

jest.mock('../../store/toastStore', () => ({
  toastService: {
    show: jest.fn(),
    confirm: jest.fn(),
  },
}))

jest.mock('../../components/operators/OperatorRoleStep', () => ({
  OperatorRoleStep: ({ formData }: { formData: { governorateName?: string } }) => {
    const { Text } = require('react-native')
    return <Text testID="mock-op-gov">{formData.governorateName}</Text>
  },
}))

jest.mock('../../components/operators/OperatorEquipCertsStep', () => ({
  OperatorEquipCertsStep: () => null,
}))

jest.mock('../../components/operators/OperatorRatesLocationStep', () => ({
  OperatorRatesLocationStep: () => null,
}))

describe('D-296 Operators Strict Type Safety & Behavioral Parity', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSearchId = 'op-edit-1'
  })

  it('EditOperatorScreen reads nested governorate.nameAr and surfaces array mutation errors', async () => {
    const mutateMock = jest.fn((_args, opts) => {
      opts.onError({ isAxiosError: true, response: { data: { message: ['رسالة خطأ أولى', 'رسالة ثانية'] } } })
    })
    ;(useUpdateOperator as jest.Mock).mockReturnValue({ mutate: mutateMock, isPending: false })
    ;(useOperatorItem as jest.Mock).mockReturnValue({
      data: {
        id: 'op-edit-1',
        operatorType: 'OPERATOR',
        title: 'مشغل حفار محترف',
        description: 'خبرة تزيد عن 10 سنوات في المشاريع الكبرى',
        experienceYears: 10,
        equipmentTypes: ['EXCAVATOR'],
        certifications: ['ROP'],
        dailyRate: 40,
        governorateId: 1,
        wilayaId: 10,
        governorate: { nameAr: 'مسقط' },
        wilaya: { nameAr: 'السيب' },
      },
      isLoading: false,
      isError: false,
    })

    const { getByTestId, getByText } = await render(<EditOperatorScreen />)

    await waitFor(() => {
      expect(getByTestId('mock-op-gov').props.children).toBe('مسقط')
    })

    await fireEvent.press(getByText('متابعة الخطوة التالية'))
    await fireEvent.press(getByText('متابعة الخطوة التالية'))
    await fireEvent.press(getByText('حفظ وتحديث البطاقة'))

    expect(mutateMock).toHaveBeenCalledTimes(1)
    expect(toastService.show).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'error',
      title: 'رسالة خطأ أولى',
    }))
  })
})
