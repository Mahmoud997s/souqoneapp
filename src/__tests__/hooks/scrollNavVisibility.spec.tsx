import React, { useState } from 'react'
import { Text } from 'react-native'
import { fireEvent, renderHook, screen } from '@testing-library/react-native'
import { useSharedValue } from 'react-native-reanimated'
import { NavVisibilityProvider, useNavVisibility, type NavVisibility } from '../../context/NavVisibilityContext'
import { restoreNavAtTop, showNav, stepNavVisibility, useScrollAwareNav } from '../../hooks/useScrollAwareNav'

const PAGE = 5000
const SCREEN = 800
const END = PAGE - SCREEN

async function scrollingPage(from: number, start: { rowFolded?: boolean; barHidden?: boolean } = {}, pageHeight = PAGE) {
  const { result } = await renderHook(() => ({ nav: useNavVisibility(), lastY: useSharedValue(from) }), {
    wrapper: NavVisibilityProvider,
  })
  const { nav, lastY } = result.current
  nav.navHidden.value = start.rowFolded ? 1 : 0
  nav.barHidden.value = start.barHidden ?? false
  return {
    nav,
    scrollTo(y: number) {
      stepNavVisibility(
        nav,
        {
          contentOffset: { x: 0, y },
          contentSize: { width: 390, height: pageHeight },
          layoutMeasurement: { width: 390, height: SCREEN },
        },
        lastY
      )
      return { barHidden: nav.barHidden.value, rowFolded: nav.navHidden.value === 1 }
    },
  }
}

function OpenedPage() {
  useScrollAwareNav()
  return null
}

function Opener() {
  const [open, setOpen] = useState(false)
  return open ? <OpenedPage /> : <Text onPress={() => setOpen(true)}>open</Text>
}

function WithPageOnPress({ children }: { children: React.ReactNode }) {
  return (
    <NavVisibilityProvider>
      {children}
      <Opener />
    </NavVisibilityProvider>
  )
}

describe('the bottom bar while a page scrolls', () => {
  it.each([
    ['hides on the way down', 1000, 1005, false, true],
    ['stays on a step of 4 down', 1000, 1004, false, false],
    ['comes back on the way up', 1000, 995, true, false],
    ['stays hidden on a step of 4 up', 1000, 996, true, true],
    ['shows within 60 of the top, even on the way down', 40, 60, true, false],
    ['hides past 60 from the top', 50, 61, false, true],
    ['shows within 60 of the end, even on the way down', END - 100, END - 60, true, false],
    ['stays hidden before the last 60', END - 100, END - 61, true, true],
  ])('%s', async (_rule, from, to, before, after) => {
    const page = await scrollingPage(from, { barHidden: before })
    expect(page.scrollTo(to).barHidden).toBe(after)
  })

  it('never hides on a page too short to need it', async () => {
    const page = await scrollingPage(0, {}, SCREEN + 40)
    expect(page.scrollTo(100).barHidden).toBe(false)
  })

  it('measures each step from the one before it', async () => {
    const page = await scrollingPage(1000)
    page.scrollTo(1003)
    expect(page.scrollTo(1006).barHidden).toBe(false)
    expect(page.scrollTo(1011).barHidden).toBe(true)
  })
})

describe('the filters row while a page scrolls', () => {
  it.each([
    ['folds on a step of 12 down', 1000, 1012, false, true],
    ['stays open on a smaller one', 1000, 1011, false, false],
    ['opens on a step of 12 up', 1000, 988, true, false],
    ['stays folded on a smaller one', 1000, 989, true, true],
    ['opens near the top', 70, 60, true, false],
    ['stays folded at the end of the page', END - 20, END, true, true],
  ])('%s', async (_rule, from, to, before, after) => {
    const page = await scrollingPage(from, { rowFolded: before })
    expect(page.scrollTo(to).rowFolded).toBe(after)
  })

  it.each([
    [60, 0],
    [61, 1],
  ])('momentum that ends at %i leaves it at %i', async (y, folded) => {
    const { nav } = await scrollingPage(0, { rowFolded: true })
    restoreNavAtTop(nav, y)
    expect(nav.navHidden.value).toBe(folded)
  })

  it('is open on a page opened from another one that was scrolled down', async () => {
    const { result } = await renderHook(() => useNavVisibility(), { wrapper: WithPageOnPress })
    const nav = result.current
    nav.navHidden.value = 1

    await fireEvent.press(screen.getByText('open'))

    expect(nav.navHidden.value).toBe(0)
  })
})

it('new content on a page brings back both the bottom bar and the filters row', async () => {
  const { nav } = await scrollingPage(1000, { rowFolded: true, barHidden: true })
  showNav(nav)
  expect([nav.barHidden.value, nav.navHidden.value]).toEqual([false, 0])
})
