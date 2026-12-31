import React from 'react'
import { render } from '@testing-library/react-native'
import { Colors } from '../../constants/colors'
import { FilterGlassTokens } from '../../constants/filterGlassTokens'
import { VisualFiltersBase, VisualFilterTab } from '../../components/ui/VisualFiltersBase'

jest.mock('@expo/vector-icons', () => {
  const React = require('react')
  const { Text } = require('react-native')
  return {
    Ionicons: (props: any) => <Text testID={`ionicon-${props.name}`} {...props} />,
    MaterialCommunityIcons: (props: any) => <Text testID={`mci-${props.name}`} {...props} />,
  }
})

jest.mock('expo-blur', () => ({
  BlurView: ({ children }: any) => <>{children}</>,
}))

jest.mock('expo-image', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    Image: (props: any) => <View testID="expo-image" {...props} />,
  }
})

jest.mock('../../components/navigation/glassSupport', () => ({
  useGlassSupport: () => ({ canUseGlass: false, reason: 'test' }),
  GlassSurface: ({ children }: any) => <>{children}</>,
}))

describe('Wave 2a (2.4 / F-09): Unified Color Rules', () => {
  it('FilterGlassTokens.tab active tab uses Colors.primary background and Colors.white text', () => {
    expect(FilterGlassTokens.tab.activeBg).toBe(Colors.primaryStrong)
    expect(FilterGlassTokens.tab.activeTextColor).toBe(Colors.white)
  })

  it('VisualFiltersBase renders active segmented tab (e.g. أفضل الماركات) with Colors.primary bg and #FFFFFF text', async () => {
    const tabs: VisualFilterTab[] = [
      { id: 'brands', label: 'أفضل الماركات', icon: 'ribbon-outline', items: [{ id: '1', label: 'تويوتا' }] },
      { id: 'models', label: 'الموديلات', icon: 'car-outline', items: [{ id: '2', label: 'كامري' }] },
    ]
    const { getByLabelText, getByText } = await render(
      <VisualFiltersBase tabs={tabs} defaultTab="brands" />
    )
    const { StyleSheet } = require('react-native')
    const activeTab = getByLabelText('أفضل الماركات')
    const flatTabStyle = StyleSheet.flatten(activeTab.props.style)
    expect(flatTabStyle.backgroundColor).toBe(Colors.primary)

    const activeLabel = getByText('أفضل الماركات')
    const flatTextStyle = StyleSheet.flatten(activeLabel.props.style)
    expect(flatTextStyle.color).toBe(Colors.white)
  })
})
