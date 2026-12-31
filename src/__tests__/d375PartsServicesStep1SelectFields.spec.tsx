import React from 'react'
import fs from 'fs'
import path from 'path'
import { act, fireEvent, render } from '@testing-library/react-native'
import { ServiceStep1Type } from '../components/services/wizard/ServiceStep1Type'
import { defaultServiceFormData } from '../store/serviceWizardStore'
import { SERVICE_TYPES } from '../constants/services'

describe('D-375: Services step 1 uses glass WizardSelectField dropdowns', () => {
  it('ServiceStep1Type renders glass WizardSelectField with OTHER_SERVICE as a normal option and error testID', async () => {
    const onUpdateField = jest.fn()
    const view = await render(
      <ServiceStep1Type
        formData={defaultServiceFormData}
        errors={{ serviceType: 'اختر نوع الخدمة' }}
        onUpdateField={onUpdateField}
      />
    )

    expect(view.getByTestId('service-type-select')).toBeTruthy()
    expect(view.getByTestId('service-type-select-glass-layers')).toBeTruthy()
    expect(view.queryByTestId('service-type-OTHER_SERVICE')).toBeNull()
    expect(view.getByTestId('error-service-type').props.children).toBe('اختر نوع الخدمة')

    await act(async () => {
      fireEvent.press(view.getByTestId('service-type-select'))
    })
    for (const st of SERVICE_TYPES) {
      expect(view.getByTestId(`service-type-${st.id}`)).toBeTruthy()
    }

    await act(async () => {
      fireEvent.press(view.getByTestId('service-type-OTHER_SERVICE'))
    })
    expect(onUpdateField).toHaveBeenCalledWith('serviceType', 'OTHER_SERVICE')
  })

  it('removes grid tiles, TouchableOpacity, SERVICE_TYPE_ICONS and MaterialCommunityIcons from the step 1 file', () => {
    const servicesSrc = fs.readFileSync(
      path.resolve(__dirname, '..', 'components', 'services', 'wizard', 'ServiceStep1Type.tsx'),
      'utf8'
    )

    expect(servicesSrc).toContain('WizardSelectField')
    expect(servicesSrc).not.toContain('TouchableOpacity')
    expect(servicesSrc).not.toContain('gridCard')
    expect(servicesSrc).not.toContain('typeCard')
    expect(servicesSrc).not.toContain('SERVICE_TYPE_ICONS')
    expect(servicesSrc).not.toContain('MaterialCommunityIcons')
  })
})
