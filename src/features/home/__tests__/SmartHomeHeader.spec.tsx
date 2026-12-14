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

async function renderHeader(
  scroll: number,
  onCategoryPress = jest.fn(),
  place: { label: string; empty: boolean; onPress: jest.Mock } = { label: 'حدد موقعك', empty: true, onPress: jest.fn() },
) {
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
      locationLabel={place.label}
      locationEmpty={place.empty}
      onLocationPress={place.onPress}
    />,
  )
  return { ui, onCategoryPress, place }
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

describe('SmartHomeHeader place pill (plan D15)', () => {
  it('is a real button while the title row shows: it opens the chooser and names the place for VoiceOver', async () => {
    const onPress = jest.fn()
    const { ui } = await renderHeader(0, jest.fn(), { label: 'السيب، مسقط', empty: false, onPress })
    const pill = ui.getByTestId('smart-home-location-pill')
    expect(ui.getByText('السيب، مسقط')).toBeTruthy()
    expect(pill.props.accessibilityRole).toBe('button')
    expect(pill.props.accessibilityLabel).toBe('موقعك: السيب، مسقط، اضغط للتغيير')
    await fireEvent.press(pill)
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('draws the dashed empty look only with no place', async () => {
    const empty = await renderHeader(0)
    const emptyStyle = StyleSheet.flatten(empty.ui.getByTestId('smart-home-location-pill').props.style)
    expect(emptyStyle.borderStyle).toBe('dashed')
    expect(emptyStyle.backgroundColor).toBe('transparent')

    const full = await renderHeader(0, jest.fn(), { label: 'صحار، شمال الباطنة', empty: false, onPress: jest.fn() })
    const fullStyle = StyleSheet.flatten(full.ui.getByTestId('smart-home-location-pill').props.style)
    expect(fullStyle.borderStyle).toBeUndefined()
  })

  it('takes no taps once the search bar has risen into the title row', async () => {
    const onPress = jest.fn()
    const { ui } = await renderHeader(5000, jest.fn(), { label: 'السيب، مسقط', empty: false, onPress })
    await fireEvent.press(ui.getByTestId('smart-home-location-pill'))
    expect(onPress).not.toHaveBeenCalled()
  })

  it('caps the header text size so large phone fonts do not break the rows (G6)', async () => {
    const { ui } = await renderHeader(0)
    expect(ui.getByText('ســوق ون').props.maxFontSizeMultiplier).toBe(1.3)
    expect(ui.getByText('حدد موقعك').props.maxFontSizeMultiplier).toBe(1.3)
  })
})
