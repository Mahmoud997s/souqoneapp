import React from 'react'
import { render } from '@testing-library/react-native'
import type { OwnerActionId } from '../types/ownerActions.types'
import { normalizeArabicIndicDigits } from '../utils/numberFormat'

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react')
  const { Text } = require('react-native')
  return {
    Ionicons: ({ name }: { name: string }) => ReactLib.createElement(Text, null, name),
  }
})

const sampleOwnerActions: Array<{
  id: OwnerActionId
  label: string
  tone: 'neutral' | 'danger' | 'primary'
  icon: string
}> = [
  { id: 'edit', label: 'تعديل', tone: 'neutral', icon: 'create-outline' },
  { id: 'markSold', label: 'تم البيع', tone: 'primary', icon: 'checkmark-circle-outline' },
]

describe('D-385: detail-page fixes', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('2. Address Arabic-Indic digit normalization -> Latin digits', () => {
    it('converts Arabic-Indic (٠-٩) and Extended Arabic-Indic (۰-۹) digits to ASCII 0-9', () => {
      expect(normalizeArabicIndicDigits('شارع ٨، المعبيلة ١٢')).toBe('شارع 8، المعبيلة 12')
      expect(normalizeArabicIndicDigits('مبنى ۴۵، طابق ۲')).toBe('مبنى 45، طابق 2')
      expect(normalizeArabicIndicDigits('مسقط، السيب')).toBe('مسقط، السيب')
    })
  })
})
