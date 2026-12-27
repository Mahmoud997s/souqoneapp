import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { OptionRows, type OptionRow } from '../components/sheets/OptionRows'
import { SliderRow } from '../components/sheets/SliderRow'

const row = (label: string): OptionRow => ({ id: label, label, isOn: false, onPress: jest.fn() })
const ALL: OptionRow = { ...row('الكل'), id: 'all' }
const NAMES = ['تويوتا', 'كيا', 'نيسان', 'أودي', 'فورد', 'لكزس', 'مازدا', 'هوندا', 'جيب']
const labels = () => screen.getAllByTestId(/^browse-option-(?!search)/).map(({ props }) => props.accessibilityLabel)

describe('a list to choose from', () => {
  it('a long one is searched; what is found stands without «الكل», and nothing found says so', async () => {
    await render(<OptionRows name="الماركة" rows={NAMES.map(row)} all={ALL} />)
    expect(labels()).toEqual(['الكل', ...NAMES])
    await fireEvent.changeText(screen.getByTestId('browse-option-search'), ' كيا ')
    expect(labels()).toEqual(['كيا'])
    await fireEvent.changeText(screen.getByTestId('browse-option-search'), 'زحل')
    expect(screen.getByText('ما شي يطابق «زحل»')).toBeTruthy()
  })

  it('a short one has no search over it', async () => {
    await render(<OptionRows name="الحالة" rows={[row('جديد'), row('مستعمل')]} />)
    expect(screen.queryByTestId('browse-option-search')).toBeNull()
  })
})

describe('a slider', () => {
  const YEARS = { min: 1990, max: 2027, step: 1 }
  const onChange = jest.fn()
  const move = (name: string, actionName: 'increment' | 'decrement') =>
    fireEvent(screen.getByLabelText(name), 'accessibilityAction', { nativeEvent: { actionName } })
  const show = (value?: readonly [number | null, number | null]) =>
    render(<SliderRow name="سنة الصنع" measure="year" scale={YEARS} value={value} onChange={onChange} />)
  beforeEach(() => onChange.mockClear())

  it('one end moved: the other still asks for nothing', async () => {
    await show()
    await move('سنة الصنع من', 'increment')
    expect(onChange).toHaveBeenLastCalledWith([1991, null])
  })

  it('both ends back at the slider’s own: no filter at all', async () => {
    await show([1991, null])
    await move('سنة الصنع من', 'decrement')
    expect(onChange).toHaveBeenLastCalledWith(undefined)
  })

  it('the ends never meet or cross', async () => {
    await show([2020, 2021])
    await move('سنة الصنع من', 'increment')
    await move('سنة الصنع إلى', 'decrement')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('the words follow the finger, and the filter changes when it lifts', async () => {
    await show()
    const track = screen.getByTestId('browse-slider-year').children[1]
    if (typeof track === 'string') throw new Error('The slider has no track')
    await fireEvent(track, 'layout', { nativeEvent: { layout: { width: 320 } } })
    const thumbs = screen.getByTestId('mock-multi-slider')
    await fireEvent(thumbs, 'valuesChange', [2015, 2027])
    expect(screen.getByTestId('browse-slider-year-words').props.children).toBe('من 2015')
    expect(onChange).not.toHaveBeenCalled()
    await fireEvent(thumbs, 'valuesChangeFinish', [2015, 2027])
    expect(onChange).toHaveBeenCalledWith([2015, null])
  })
})
