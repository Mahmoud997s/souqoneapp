import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { SmartHomeHeader } from '../components/header/SmartHomeHeader'
import { HOME_CATEGORIES } from '../../../constants/homeCategories'
import { BrandHeaderTokens, GlassFaceTokens } from '../../../constants/topBarTokens'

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
const liquidSupport = { kind: 'liquid', GlassView: (p: any) => { const { View } = require('react-native'); return <View {...p} /> } } as any

async function renderHeader(
  scroll: number,
  onCategoryPress = jest.fn(),
  place: { label: string; onPress: jest.Mock } = { label: 'حدد موقعك', onPress: jest.fn() },
  glassSupport = blurSupport,
  unreadCount = 0,
) {
  const ui = await render(
    <SmartHomeHeader
      motionY={{ value: scroll } as any}
      gridHeight={{ value: 120 } as any}
      insetTop={44}
      userName={null}
      unreadCount={unreadCount}
      glassSupport={glassSupport}
      onCategoryPress={onCategoryPress}
      onSearchPress={jest.fn()}
      onChatPress={jest.fn()}
      onBellPress={jest.fn()}
      locationLabel={place.label}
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

  it('draws the search bar on the shared brand face and keeps the filter a plain white button (no glass on glass)', async () => {
    const { ui } = await renderHeader(0)
    const face = StyleSheet.flatten(ui.getByTestId('smart-home-search-face').props.style)
    expect(face.backgroundColor).toBe(GlassFaceTokens.onBrand.backing)
    expect(face.borderColor).toBe(GlassFaceTokens.onBrand.borderColor)
    const filter = StyleSheet.flatten(ui.getByTestId('smart-home-search-filter').props.style)
    expect(filter.backgroundColor).toBe(BrandHeaderTokens.filterBg)
    expect(filter.borderColor).toBe(BrandHeaderTokens.filterBorderColor)
    expect(ui.queryByTestId('smart-home-search-filter-face')).toBeNull()
  })

  it('puts real glass under every control only where liquid glass exists, and none on the blur fallback', async () => {
    const blur = await renderHeader(0)
    expect(blur.ui.queryAllByTestId(/-face-glass/).length).toBe(0)
    const liquid = await renderHeader(0, jest.fn(), undefined, liquidSupport)
    for (const id of ['smart-home-logo-face', 'smart-home-chat-btn-face', 'smart-home-bell-btn-face', 'smart-home-search-face', 'smart-home-location-face']) {
      expect(liquid.ui.getByTestId(`${id}-glass-glass-liquid`)).toBeTruthy()
    }
    for (const c of HOME_CATEGORIES) {
      expect(liquid.ui.getByTestId(`smart-home-tab-${c.id}-face-glass-glass-liquid`)).toBeTruthy()
    }
  })
})

describe('SmartHomeHeader bell', () => {
  it('has no badge when every notification was read', async () => {
    const { ui } = await renderHeader(0)
    expect(ui.queryByTestId('smart-home-bell-badge')).toBeNull()
    expect(ui.getByTestId('smart-home-bell-btn').props.accessibilityLabel).toBe('الإشعارات')
  })

  it.each([
    [3, '3'],
    [120, '99+'],
  ])('with %i unread shows %s, and says the whole number', async (unread, shown) => {
    const { ui } = await renderHeader(0, undefined, undefined, undefined, unread)
    expect(ui.getByTestId('smart-home-bell-badge')).toHaveTextContent(shown)
    expect(ui.getByTestId('smart-home-bell-btn').props.accessibilityLabel).toBe(`الإشعارات، ${unread} غير مقروءة`)
  })
})

describe('SmartHomeHeader place pill (plan D15)', () => {
  it('is a real button while the title row shows: it opens the chooser and names the place for VoiceOver', async () => {
    const onPress = jest.fn()
    const { ui } = await renderHeader(0, jest.fn(), { label: 'السيب، مسقط', onPress })
    const pill = ui.getByTestId('smart-home-location-pill')
    expect(ui.getByText('السيب، مسقط')).toBeTruthy()
    expect(pill.props.accessibilityRole).toBe('button')
    expect(pill.props.accessibilityLabel).toBe('موقعك: السيب، مسقط، اضغط للتغيير')
    await fireEvent.press(pill)
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('keeps the same glass look with or without a place', async () => {
    const empty = await renderHeader(0)
    const full = await renderHeader(0, jest.fn(), { label: 'صحار، شمال الباطنة', onPress: jest.fn() })
    const a = StyleSheet.flatten(empty.ui.getByTestId('smart-home-location-face').props.style)
    const b = StyleSheet.flatten(full.ui.getByTestId('smart-home-location-face').props.style)
    expect(a).toEqual(b)
    expect(StyleSheet.flatten(empty.ui.getByTestId('smart-home-location-pill').props.style).borderStyle).toBeUndefined()
  })

  it('takes no taps once the search bar has risen into the title row', async () => {
    const onPress = jest.fn()
    const { ui } = await renderHeader(5000, jest.fn(), { label: 'السيب، مسقط', onPress })
    await fireEvent.press(ui.getByTestId('smart-home-location-pill'))
    expect(onPress).not.toHaveBeenCalled()
  })

  it('caps the header text size so large phone fonts do not break the rows (G6)', async () => {
    const { ui } = await renderHeader(0)
    expect(ui.getByText('ســوق ون').props.maxFontSizeMultiplier).toBe(1.3)
    expect(ui.getByText('حدد موقعك').props.maxFontSizeMultiplier).toBe(1.3)
  })
})
