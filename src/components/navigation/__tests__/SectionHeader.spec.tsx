import React from 'react'
import * as fs from 'fs'
import * as path from 'path'
import { fireEvent, render } from '@testing-library/react-native'
import { SectionHeader } from '../SectionHeader'
import { headerContentTop, headerFullHeight } from '../BrandHeader'

jest.mock('expo-router', () => require('../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock())

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

jest.mock('react-native-reanimated', () => {
  const mock = jest.requireActual('react-native-reanimated/mock')
  return { ...mock, useReducedMotion: jest.fn(() => false) }
})

jest.mock('../../../hooks/useProfile', () => ({
  clampUnreadCount: (n: number) => n,
  useUnreadNotificationsCount: () => 3,
}))

jest.mock('@expo/vector-icons', () => {
  const { View } = require('react-native')
  return { Ionicons: (p: any) => <View testID={`icon-${p.name}`} /> }
})

const liquidSupport = { kind: 'liquid', GlassView: (p: any) => { const { View } = require('react-native'); return <View {...p} /> } } as any

async function renderHeader() {
  const props = {
    onSearchPress: jest.fn(),
    onBackPress: jest.fn(),
    onBellPress: jest.fn(),
  }
  const ui = await render(
    <SectionHeader
      scrollY={{ value: 0 } as any}
      glassSupport={liquidSupport}
      title="ســوق ون للسيارات"
      subtitle="أفضل عروض وإعلانات السيارات"
      searchPlaceholder="عن أي سيارة تبحث؟"
      {...props}
    />,
  )
  return { ui, ...props }
}

describe('SectionHeader (the home brand header on the section pages)', () => {
  it('shows the section title, subtitle and search, and the back button in the logo place', async () => {
    const { ui, onBackPress, onSearchPress, onBellPress } = await renderHeader()
    expect(ui.getByText('ســوق ون للسيارات')).toBeTruthy()
    expect(ui.getByText('أفضل عروض وإعلانات السيارات')).toBeTruthy()
    expect(ui.getByText('عن أي سيارة تبحث؟')).toBeTruthy()
    await fireEvent.press(ui.getByTestId('section-back-btn'))
    await fireEvent.press(ui.getByTestId('section-search'))
    await fireEvent.press(ui.getByTestId('section-bell-btn'))
    expect(onBackPress).toHaveBeenCalledTimes(1)
    expect(onSearchPress).toHaveBeenCalledTimes(1)
    expect(onBellPress).toHaveBeenCalledTimes(1)
    expect(ui.getByTestId('section-bell-btn').props.accessibilityLabel).toBe('الإشعارات، 3 غير مقروءة')
  })

  it('draws the same brand fill, wavy edge and glass controls as the home header', async () => {
    const { ui } = await renderHeader()
    expect(ui.getByTestId('section-header-fill')).toBeTruthy()
    expect(ui.getByTestId('section-header-wave')).toBeTruthy()
    for (const id of ['section-back-btn-face', 'section-chat-btn-face', 'section-bell-btn-face', 'section-search-face']) {
      expect(ui.getByTestId(`${id}-glass-glass-liquid`)).toBeTruthy()
    }
  })

  it('puts the content 12 under the open header, the same as home', () => {
    expect(headerContentTop(44)).toBe(headerFullHeight(44) + 12)
  })
})

describe('Section landing pages use the shared header', () => {
  const root = path.resolve(__dirname, '../../../..')
  for (const page of ['cars', 'buses', 'parts', 'equipment', 'services']) {
    it(`${page}: SectionHeader and headerContentTop, no old header or hand-written spacing`, () => {
      const src = fs.readFileSync(path.join(root, 'app', page, 'index.tsx'), 'utf8')
      expect(src).toContain('<SectionHeader')
      expect(src).toContain('headerContentTop(insets.top)')
      expect(src).toContain('settleHeaderTo')
      expect(src).not.toContain('AnimatedHeroHeader')
      expect(src).not.toMatch(/insets\.top \+ 106/)
    })
  }
})
