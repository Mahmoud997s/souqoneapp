import React from 'react'
import { StyleSheet } from 'react-native'
import fs from 'fs'
import path from 'path'
import { act, cleanup, fireEvent, render } from '@testing-library/react-native'
import { PartStep4Compatibility } from '../components/parts/wizard/PartStep4Compatibility'
import { ServiceStep4Schedule } from '../components/services/wizard/ServiceStep4Schedule'
import { defaultPartFormData } from '../store/partWizardStore'
import { defaultServiceFormData } from '../store/serviceWizardStore'

jest.mock('../api/cars', () => ({
  carsApi: {
    getBrands: jest.fn().mockResolvedValue([{ id: 'b1', name: 'Toyota', nameAr: 'تويوتا' }]),
    getModels: jest.fn().mockResolvedValue([{ id: 'm1', name: 'Camry', nameAr: 'كامري' }]),
    getTrims: jest.fn().mockResolvedValue([]),
  },
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
}))

jest.mock('expo-blur', () => ({
  BlurView: ({ children }: any) => <>{children}</>,
}))

jest.mock('../api/buses', () => ({
  busesApi: {
    getManufacturers: jest.fn().mockResolvedValue([{ id: 'man-1', name: 'Toyota', nameAr: 'تويوتا' }]),
    getModels: jest.fn().mockResolvedValue([{ id: 'mod-1', name: 'Coaster', nameAr: 'كوستر' }]),
  },
}))

jest.mock('react-native-modal-datetime-picker', () => {
  const React = require('react')
  const { View } = require('react-native')
  return function MockDateTimePickerModal(props: any) {
    return props.isVisible ? <View testID="mock-time-picker-modal" /> : null
  }
})

describe('D-374: small add/switch buttons, raw text inputs & time pickers glass skin', () => {
  afterEach(async () => {
    await act(async () => {})
    cleanup()
  })

  it('PartStep4Compatibility wraps custom model row in GlassInputShell and adds custom model', async () => {
    const onUpdateField = jest.fn()
    const view = await render(
      <PartStep4Compatibility
        formData={{
          ...defaultPartFormData,
          compatibleVehicleTypes: ['CAR'],
          compatibleMakes: ['toyota'],
          compatibleModels: [],
        }}
        errors={{}}
        onUpdateField={onUpdateField}
      />
    )

    expect(view.getByTestId('glass-input-shell-surface-layers')).toBeTruthy()
    const input = view.getByTestId('custom-model-input')
    const addBtn = view.getByTestId('add-custom-model-btn')

    await fireEvent.changeText(input, 'Corolla')
    await fireEvent.press(addBtn)
    expect(onUpdateField).toHaveBeenCalledWith('compatibleModels', ['Corolla'])
  })

  it('ServiceStep4Schedule renders GlassPickerButton for open/close time buttons with justifyContent flex-start and preserves handlers', async () => {
    const onUpdateField = jest.fn()
    const view = await render(
      <ServiceStep4Schedule
        formData={{
          ...defaultServiceFormData,
          workingHoursOpen: '08:00',
          workingHoursClose: '20:00',
        }}
        errors={{}}
        onUpdateField={onUpdateField}
      />
    )

    expect(view.getByTestId('open-time-btn-glass-layers')).toBeTruthy()
    expect(view.getByTestId('close-time-btn-glass-layers')).toBeTruthy()

    const openStyle = StyleSheet.flatten(view.getByTestId('open-time-btn').props.style)
    expect(openStyle.justifyContent).toBe('flex-start')
    expect(openStyle.height).toBe(48)

    const closeStyle = StyleSheet.flatten(view.getByTestId('close-time-btn').props.style)
    expect(closeStyle.justifyContent).toBe('flex-start')
    expect(closeStyle.height).toBe(48)

    await fireEvent.press(view.getByTestId('open-time-btn'))
    expect(view.getByTestId('mock-time-picker-modal')).toBeTruthy()

    await fireEvent.press(view.getByTestId('clear-open-time'))
    expect(onUpdateField).toHaveBeenCalledWith('workingHoursOpen', null)

    await fireEvent.press(view.getByTestId('clear-close-time'))
    expect(onUpdateField).toHaveBeenCalledWith('workingHoursClose', null)
  })

  it('wires GlassInputShell / GlassPickerButton cleanly and removes dead Pressable & addBtnDisabled', () => {
    const read = (rel: string) =>
      fs.readFileSync(path.resolve(__dirname, '..', 'components', rel), 'utf8')

    expect(read('parts/wizard/PartStep4Compatibility.tsx')).toContain('GlassInputShell')
    const svcSrc = read('services/wizard/ServiceStep4Schedule.tsx')
    expect(svcSrc).toContain('GlassPickerButton')
    expect(svcSrc).not.toContain('Pressable')
  })
})
