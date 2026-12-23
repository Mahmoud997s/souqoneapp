import React from 'react'
import { ScrollView } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { FeedFilters } from '../components/list/FeedFilters'

const FILTER = 80
const VIEW = 400
const CONTENT = 700
const IDS = ['all', 'cars', 'services', 'parts', 'equipment', 'buses', 'operators'] as const

describe('the filters of the feed', () => {
  afterEach(() => jest.clearAllMocks())

  it('lists all, then the sections, and marks the chosen one alone', async () => {
    const ui = await render(<FeedFilters selected="parts" onSelect={jest.fn()} />)
    const filters = ui.getAllByRole('button')
    expect(filters.map((filter) => filter.props.accessibilityLabel)).toEqual([
      'الكل',
      'سيارات',
      'خدمات',
      'قطع غيار',
      'معدات',
      'حافلات',
      'المشغلين',
    ])
    expect(filters.filter((filter) => filter.props.accessibilityState.selected)).toEqual([ui.getByTestId('home-filter-parts')])
  })

  it('tells which one was pressed', async () => {
    const onSelect = jest.fn()
    const ui = await render(<FeedFilters selected="all" onSelect={onSelect} />)
    await fireEvent.press(ui.getByText('حافلات'))
    expect(onSelect).toHaveBeenCalledWith('buses')
  })

  it('brings the chosen one to the middle too when its own place is the last to be known', async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {})
    const ui = await render(<FeedFilters selected="equipment" onSelect={jest.fn()} />)
    const row = ui.getByTestId('home-filters-row')
    await fireEvent(row, 'layout', { nativeEvent: { layout: { width: VIEW } } })
    await fireEvent(row, 'contentSizeChange', CONTENT, 33)
    expect(scrollTo).not.toHaveBeenCalled()
    await fireEvent(ui.getByTestId('home-filter-equipment'), 'layout', {
      nativeEvent: { layout: { x: 400, y: 0, width: FILTER, height: 33 } },
    })
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 400 + FILTER / 2 - VIEW / 2, animated: false })
  })

  it('brings the chosen one to the middle, at once when the row is first drawn', async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {})
    const ui = await render(<FeedFilters selected="equipment" onSelect={jest.fn()} />)
    const row = ui.getByTestId('home-filters-row')
    for (const [index, id] of IDS.entries()) {
      await fireEvent(ui.getByTestId(`home-filter-${id}`), 'layout', {
        nativeEvent: { layout: { x: index * 100, y: 0, width: FILTER, height: 33 } },
      })
    }
    await fireEvent(row, 'layout', { nativeEvent: { layout: { width: VIEW } } })
    expect(scrollTo).not.toHaveBeenCalled()
    await fireEvent(row, 'contentSizeChange', CONTENT, 33)
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 400 + FILTER / 2 - VIEW / 2, animated: false })

    await ui.rerender(<FeedFilters selected="cars" onSelect={jest.fn()} />)
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: true })
    await ui.rerender(<FeedFilters selected="operators" onSelect={jest.fn()} />)
    expect(scrollTo).toHaveBeenLastCalledWith({ x: CONTENT - VIEW, animated: true })
  })
})
