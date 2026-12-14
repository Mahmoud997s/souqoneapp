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

async function renderHeader(scroll: number, onCategoryPress = jest.fn()) {
  const ui = await render(
    <SmartHomeHeader
      motionY={{ value: scroll } as any}
      gridHeight={{ value: 120 } as any}
      insetTop={44}
      userName={null}
      unreadCount={0}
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

  // The test runtime reports liquid glass (iOS 26), the path where opacity breaks the effect.
  const effectOf = (ui: any, id: string) => ui.getByTestId(`${id}-glass-glass-liquid`).children[0].props.glassEffectStyle

  /** Fails if any view above this one has an opacity below 1 (UIKit then skips the glass). */
  function expectNoFadeAbove(node: any) {
    for (let n = node.parent; n; n = n.parent) {
      const o = StyleSheet.flatten(n.props?.style)?.opacity
      if (o !== undefined) expect(o).toBe(1)
    }
  }

  it('keeps the app glass on the field, filter and both buttons', async () => {
    const { ui } = await renderHeader(0)
    expect(ui.getByTestId('smart-home-search-field-glass-glass-liquid')).toBeTruthy()
    expect(ui.getByTestId('smart-home-search-pill-glass-glass-liquid')).toBeTruthy()
    // field, pill, the filter's 2 shapes and the 2 buttons (the logo disc keeps its own)
    expect(ui.getAllByTestId(/-glass-liquid$/).filter((n: any) => !n.props.testID.startsWith('smart-home-logo')).length).toBe(6)
    const filter = StyleSheet.flatten(ui.getByTestId('smart-home-search-filter').props.style)
    expect(filter.borderWidth).toBeUndefined()
    expect(filter.backgroundColor).toBeUndefined()
  })

  it('at the top: the wide field glass is on, the pill glass is off, and no glass view sits under a fade', async () => {
    const top = (await renderHeader(0)).ui
    expect(effectOf(top, 'smart-home-search-field').style).toBe('regular')
    expect(effectOf(top, 'smart-home-search-pill').style).toBe('none')
    for (const g of top.getAllByTestId(/-glass-liquid$/)) expectNoFadeAbove(g)
  })

  it('once closed: the glass swaps whole shapes (UIKit animates it), still with no fade above any glass view', async () => {
    const closed = (await renderHeader(5000)).ui
    expect(effectOf(closed, 'smart-home-search-field').style).toBe('none')
    expect(effectOf(closed, 'smart-home-search-pill').style).toBe('regular')
    for (const g of closed.getAllByTestId(/-glass-liquid$/)) expectNoFadeAbove(g)
  })

  it('moves the field shapes by transform only: no size, place, radius, font or opacity per frame', async () => {
    const { ui } = await renderHeader(300)
    const find = (id: string, n: any): any => {
      if (!n || typeof n === 'string') return null
      if (n.props?.testID === id) return n
      for (const c of n.children ?? []) {
        const hit = find(id, c)
        if (hit) return hit
      }
      return null
    }
    const tree = ui.toJSON()
    for (const id of ['smart-home-search-field', 'smart-home-search-pill']) {
      const node = find(id, tree)
      expect(node).not.toBeNull()
      const own = StyleSheet.flatten(node.props.style)
      const { position, top, left, right, bottom, ...moving } = own
      expect({ position, top, left, right, bottom }).toEqual({ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 })
      expect(Object.keys(moving).filter((k) => k !== 'transform')).toEqual([])
    }
  })
})
