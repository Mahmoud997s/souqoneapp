import React from 'react'
import { AccessibilityInfo, Platform, View } from 'react-native'
import { act, cleanup, render } from '@testing-library/react-native'
import { resetGlassSupportForTests, useGlassSupport } from '../../components/navigation/glassCapability'

const MockGlassView = (props: React.ComponentProps<typeof View>) => <View {...props} />
jest.mock('expo-glass-effect', () => ({
  GlassView: MockGlassView,
  GlassContainer: MockGlassView,
  isLiquidGlassAvailable: () => true,
  isGlassEffectAPIAvailable: () => true,
}))

function Surface({ id, kinds }: { id: number; kinds: Record<number, string> }) {
  kinds[id] = useGlassSupport().kind
  return null
}

describe('useGlassSupport shares one Reduce Transparency read (home cards)', () => {
  const originalOS = Platform.OS
  let changed: ((enabled: boolean) => void) | null = null
  const remove = jest.fn()

  beforeEach(() => {
    resetGlassSupportForTests()
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'ios' })
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false)
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(((_event: string, handler: (v: boolean) => void) => {
      changed = handler
      return { remove }
    }) as never)
  })

  afterEach(() => {
    cleanup()
    jest.restoreAllMocks()
    remove.mockClear()
    changed = null
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => originalOS })
  })

  it('reads the setting once and listens once for many surfaces, with the same answers as before', async () => {
    const kinds: Record<number, string> = {}
    const ui = await render(
      <>
        {Array.from({ length: 20 }, (_, i) => (
          <Surface key={i} id={i} kinds={kinds} />
        ))}
      </>,
    )
    await act(async () => {})
    expect(AccessibilityInfo.isReduceTransparencyEnabled).toHaveBeenCalledTimes(1)
    expect(AccessibilityInfo.addEventListener).toHaveBeenCalledTimes(1)
    expect(new Set(Object.values(kinds))).toEqual(new Set(['liquid']))

    // Turning Reduce Transparency on moves every surface to blur, and back.
    await act(async () => changed?.(true))
    expect(new Set(Object.values(kinds))).toEqual(new Set(['blur']))
    await act(async () => changed?.(false))
    expect(new Set(Object.values(kinds))).toEqual(new Set(['liquid']))

    // The one listener goes when the last surface goes.
    await ui.unmount()
    expect(remove).toHaveBeenCalledTimes(1)
  })

  it('starts as blur until the setting is known, as before', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockReturnValue(new Promise(() => {}))
    const kinds: Record<number, string> = {}
    await render(<Surface id={0} kinds={kinds} />)
    expect(kinds[0]).toBe('blur')
  })
})
