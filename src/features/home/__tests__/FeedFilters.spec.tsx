import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { useSharedValue, withTiming } from 'react-native-reanimated'
import { Colors } from '../../../constants/colors'
import { FeedFilters } from '../components/list/FeedFilters'
import { StickyFiltersBar } from '../components/list/StickyFiltersBar'

jest.mock('react-native-reanimated', () => {
  const mocked = jest.requireActual('./homeListMocks').reanimatedOnTestEvents()
  return { ...mocked, withTiming: jest.fn(mocked.withTiming) }
})

const VIEW = 400
const PILL = 80
const GAP = 8
const SIDE = 16
const IDS = ['all', 'cars', 'services', 'parts', 'equipment', 'buses', 'operators'] as const
const END = 2 * SIDE + IDS.length * PILL + (IDS.length - 1) * GAP - VIEW
/** The swipe that puts a pill in the middle of the row. */
const middleOf = (id: (typeof IDS)[number]) => SIDE + IDS.indexOf(id) * (PILL + GAP) + PILL / 2 - VIEW / 2

const layout = (width: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height: 47 } } })
/** The style of a moving view is read when it is drawn, so the row is drawn again before looking. */
const drawAgain = (selected: (typeof IDS)[number]) => screen.rerender(<FeedFilters selected={selected} onSelect={jest.fn()} />)

const swiped = () => {
  let node = screen.getByTestId('home-filter-all').parent
  while (node && !StyleSheet.flatten(node.props.style)?.transform) node = node.parent
  return StyleSheet.flatten(node?.props.style).transform[0].translateX
}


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

  describe('in a row wider than the screen', () => {
    const measureAll = async () => {
      await fireEvent(screen.getByTestId('home-filters-row'), 'layout', layout(VIEW))
      for (const id of IDS) await fireEvent(screen.getByTestId(`home-filter-${id}`), 'layout', layout(PILL))
    }

    it('starts with the chosen one in the middle, at once', async () => {
      await render(<FeedFilters selected="parts" onSelect={jest.fn()} />)
      await measureAll()
      await drawAgain('parts')
      expect(swiped()).toBe(middleOf('parts'))
      expect(withTiming).not.toHaveBeenCalled()
    })

    it('slides to another one when it is chosen, and stops at the ends of the row', async () => {
      await render(<FeedFilters selected="parts" onSelect={jest.fn()} />)
      await measureAll()

      await drawAgain('operators')
      expect(jest.mocked(withTiming).mock.calls.map(([to]) => to)).toEqual([END])
      await drawAgain('operators')
      expect(swiped()).toBe(END)

      await drawAgain('cars')
      await drawAgain('cars')
      expect(swiped()).toBe(0)
    })
  })
})

// From his phone (Dec 23, iOS 26): the bar's filters were blurred, and the page showed through the bar.
describe('the filters stuck to the top of the screen', () => {
  function ShownBar() {
    return <StickyFiltersBar isShown={useSharedValue(true)} selected="all" onSelect={jest.fn()} />
  }

  it('hold no scroll view, since the phone blurs the top of one that stands under the clock', async () => {
    const { container } = await render(<ShownBar />)
    expect(container.queryAll((node) => String(node.type).includes('Scroll'))).toHaveLength(0)
  })

  it('lie on a bar the page does not show through', async () => {
    await render(<ShownBar />)
    expect(StyleSheet.flatten(screen.getByTestId('home-sticky-filters').props.style).backgroundColor).toBe(Colors.homePage)
  })
})
