import React from 'react'
import { TextInput } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}))

import { OmaniPhoneField } from '../components/forms/OmaniPhoneField'

describe('Profile Edit UI Enhancements (Spec 086)', () => {
  /* ─────────────────────────────────────────────────────────────
   * 1. OmaniPhoneField: Vertical Centering and RTL Explanatory Text
   * ───────────────────────────────────────────────────────────── */
  describe('OmaniPhoneField Vertical Centering & RTL Hint', () => {
    it('renders phone input with LTR digits and vertical centering', () => {
      const onChange = jest.fn()
      let tree: TestRenderer.ReactTestRenderer
      act(() => {
        tree = TestRenderer.create(
          <OmaniPhoneField
            label="رقم الهاتف"
            value="91234567"
            onChangeText={onChange}
            testID="edit-profile-phone-input"
          />
        )
      })

      const input = tree!.root.findByType(TextInput)
      expect(input.props.textAlignVertical).toBe('center')
      expect(input.props.keyboardType).toBe('phone-pad')

      // Flatten styles to verify properties
      const style = Array.isArray(input.props.style)
        ? Object.assign({}, ...input.props.style)
        : input.props.style

      expect(style.writingDirection).toBe('ltr')
      expect(style.textAlign).toBe('left')
      expect(style.textAlignVertical).toBe('center')
    })

    it('hands on Arabic digits as the digits the server reads', () => {
      const onChange = jest.fn()
      let tree: TestRenderer.ReactTestRenderer
      act(() => {
        tree = TestRenderer.create(
          <OmaniPhoneField label="رقم الهاتف" value="" onChangeText={onChange} testID="edit-profile-phone-input" />
        )
      })

      act(() => {
        tree!.root.findByType(TextInput).props.onChangeText('٩١٢٣٤٥٦٧')
      })

      expect(onChange).toHaveBeenCalledWith('91234567')
    })

    it('renders explanatory hint with natural RTL start alignment and full width', () => {
      let tree: TestRenderer.ReactTestRenderer
      act(() => {
        tree = TestRenderer.create(
          <OmaniPhoneField
            label="رقم الهاتف"
            testID="edit-profile-phone-input"
            hint="رقمك بيظهر للمشتري عند الاتصال أو الواتساب فقط"
            value=""
            onChangeText={jest.fn()}
          />
        )
      })

      const hint = tree!.root.findByProps({ children: 'رقمك بيظهر للمشتري عند الاتصال أو الواتساب فقط' })
      expect(hint).toBeTruthy()

      const style = Array.isArray(hint.props.style)
        ? Object.assign({}, ...hint.props.style)
        : hint.props.style

      expect(style.textAlign).toBe('left')
      expect(style.alignSelf).toBe('stretch')
    })

    it('renders error message with natural RTL start alignment and full width', () => {
      let tree: TestRenderer.ReactTestRenderer
      act(() => {
        tree = TestRenderer.create(
          <OmaniPhoneField
            label="رقم الهاتف"
            testID="edit-profile-phone-input"
            value=""
            onChangeText={jest.fn()}
            error="رقم عماني غير صحيح"
          />
        )
      })

      const error = tree!.root.findByProps({ testID: 'edit-profile-phone-input-error' })
      expect(error).toBeTruthy()

      const style = Array.isArray(error.props.style)
        ? Object.assign({}, ...error.props.style)
        : error.props.style

      expect(style.textAlign).toBe('left')
      expect(style.alignSelf).toBe('stretch')
    })
  })
})
