import React from 'react'
import { fireEvent, render } from '@testing-library/react-native'
import type { AppInputProps } from '../../../components/ui/AppInput'
import { RegisterPage } from '../pages/RegisterPage'

const mockDrawn: string[] = []

jest.mock('expo-router', () => require('../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock())
// The real field, wrapped only to note each time it is drawn.
jest.mock('../../../components/ui/AppInput', () => {
  const ReactMock = require('react')
  const { AppInput } = jest.requireActual('../../../components/ui/AppInput')
  return {
    AppInput: ReactMock.forwardRef((props: AppInputProps, ref: unknown) => {
      mockDrawn.push(props.testID ?? '')
      return ReactMock.createElement(AppInput, { ...props, ref })
    }),
  }
})

describe('typing in the sign-up form', () => {
  it('draws again only the field being typed in', async () => {
    const screen = await render(<RegisterPage />)
    await fireEvent.changeText(screen.getByTestId('register-name-input'), 'أ')
    mockDrawn.length = 0

    await fireEvent.changeText(screen.getByTestId('register-name-input'), 'أح')

    expect(new Set(mockDrawn)).toEqual(new Set(['register-name-input']))
  })
})
