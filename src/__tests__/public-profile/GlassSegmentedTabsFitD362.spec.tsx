import React from 'react'
import { StyleSheet } from 'react-native'
import { render, fireEvent } from '@testing-library/react-native'
import { GlassSegmentedTabs } from '../../components/ui/GlassSegmentedTabs'
import { Colors } from '../../constants/colors'

const tabList = [
  { key: 'car', label: 'سيارات', count: 5 },
  { key: 'bus', label: 'باصات', count: 2 },
  { key: 'equipment', label: 'معدات', count: 1 },
  { key: 'part', label: 'قطع غيار', count: 3 },
  { key: 'service', label: 'خدمات', count: 4 },
]

describe('D-362: GlassSegmentedTabs equal-width 5 tabs, no horizontal scroll, lower height', () => {
  it('renders all 5 tabs in a non-scrolling View row with flex: 1, stacked label+count, and lower height', async () => {
    const onSelect = jest.fn()
    const { getByTestId, getAllByRole, getByRole, getByText, toJSON } = await render(
      <GlassSegmentedTabs testID="tabs" rowTestID="tabs-row" surfaceTestID="tabs-surface" tabs={tabList} selectedKey="car" onSelect={onSelect} />
    )

    // No ScrollView
    expect(JSON.stringify(toJSON())).not.toContain('RCTScrollView')

    // Track padding 3 + GlassSurface intact
    const trackStyle = StyleSheet.flatten(getByTestId('tabs').props.style)
    expect(trackStyle.padding).toBe(3)
    expect(getByTestId('tabs-surface-glass-liquid')).toBeTruthy()

    // Row container
    const rowStyle = StyleSheet.flatten(getByTestId('tabs-row').props.style)
    expect(rowStyle.flexDirection).toBe('row')

    // All 5 tabs equal width flex:1, minWidth:0, stacked column, lower height (<= 36)
    const tabs = getAllByRole('tab')
    expect(tabs).toHaveLength(5)
    for (const tab of tabs) {
      const style = StyleSheet.flatten(tab.props.style)
      expect(style.flex).toBe(1)
      expect(style.minWidth).toBe(0)
      expect(style.flexDirection).toBe('column')
      expect(style.minHeight).toBeLessThanOrEqual(36)
    }

    // Label props
    const partsLabel = getByText('قطع غيار')
    const labelStyle = StyleSheet.flatten(partsLabel.props.style)
    expect(labelStyle.fontSize).toBe(11)
    expect(partsLabel.props.numberOfLines).toBe(1)
    expect(partsLabel.props.adjustsFontSizeToFit).toBe(true)

    // Selected state & a11y preserved
    const selectedTab = getByRole('tab', { name: 'سيارات، 5' })
    expect(StyleSheet.flatten(selectedTab.props.style).backgroundColor).toBe(Colors.primary)
    fireEvent.press(getByRole('tab', { name: 'خدمات، 4' }))
    expect(onSelect).toHaveBeenCalledWith('service')
  })
})
