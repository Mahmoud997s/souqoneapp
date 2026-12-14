import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { SmartHomeHeader } from '../components/header/SmartHomeHeader'
import { HOME_CATEGORIES } from '../../../constants/homeCategories'
import { TopBarTokens } from '../../../constants/topBarTokens'

// The Reanimated test mock never runs reactions; run them once, as the UI thread would
// on its first frame, so a tab knows whether the grid has folded.
jest.mock('react-native-reanimated', () => {
  const mock = jest.requireActual('react-native-reanimated/mock')
  return {
    ...mock,
    useAnimatedReaction: (prepare: () => unknown, react: (now: unknown, prev: unknown) => void) => {
      jest.requireActual('react').useEffect(() => {
        react(prepare(), null)
      })
    },
  }
})

jest.mock('@expo/vector-icons', () => {
  const { View } = require('react-native')
  return {
    Ionicons: (p: any) => <View testID={`icon-${p.name}`} />,
    MaterialCommunityIcons: (p: any) => <View testID={`mci-${p.name}`} />,
  }
})

jest.mock('expo-image', () => {
  const { View } = require('react-native')
  return { Image: (p: any) => <View {...p} /> }
})

const blurSupport = { kind: 'blur' } as any

async function renderHeader(scroll: number, onCategoryPress = jest.fn()) {
  const ui = await render(
    <SmartHomeHeader
      motionY={{ value: scroll } as any}
      gridHeight={{ value: 120 } as any}
      insetTop={44}
      userName={null}
      unreadCount={0}
      glassSupport={blurSupport}
      onCategoryPress={onCategoryPress}
      onSearchPress={jest.fn()}
      onChatPress={jest.fn()}
      onBellPress={jest.fn()}
    />,
  )
  return { ui, onCategoryPress }
}

describe('SmartHomeHeader tabs and search bar', () => {
  it('once the grid has folded, each tab hands its own entry up to open its page', async () => {
    const { ui, onCategoryPress } = await renderHeader(5000)
    for (const c of HOME_CATEGORIES) {
      await fireEvent.press(ui.getByTestId(`smart-home-tab-${c.id}`))
      expect(onCategoryPress).toHaveBeenLastCalledWith(c)
    }
    expect(onCategoryPress).toHaveBeenCalledTimes(HOME_CATEGORIES.length)
  })

  it('takes no tab taps while the grid is still open', async () => {
    const { ui, onCategoryPress } = await renderHeader(0)
    await fireEvent.press(ui.getByTestId('smart-home-tab-cars'))
    expect(onCategoryPress).not.toHaveBeenCalled()
  })

  it('draws the search bar and its filter button the design system way: ice backing under glass, no grey border', async () => {
    const { ui } = await renderHeader(0)
    expect(ui.getByTestId('smart-home-search-glass-glass-blur')).toBeTruthy()
    expect(ui.getByTestId('smart-home-search-filter-glass-glass-blur')).toBeTruthy()
    const filter = StyleSheet.flatten(ui.getByTestId('smart-home-search-filter').props.style)
    expect(filter.borderWidth).toBeUndefined()
    expect(filter.backgroundColor).toBeUndefined()
    const washes = ui.getAllByTestId(/smart-home-search(-filter)?-glass-wash-overlay/)
    for (const w of washes) {
      expect(StyleSheet.flatten(w.props.style).backgroundColor).toBe(TopBarTokens.iceGlass)
    }
  })
})
