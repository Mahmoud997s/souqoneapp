import { Platform } from 'react-native'
import * as Haptics from 'expo-haptics'
import { pressHaptic, PressHaptics } from './pressHaptics'

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  AndroidHaptics: {
    Virtual_Key: 'virtual-key',
    Segment_Tick: 'segment-tick',
    Confirm: 'confirm',
  },
}))

const setOS = (os: 'ios' | 'android') => Object.defineProperty(Platform, 'OS', { value: os, configurable: true })

describe('pressHaptic', () => {
  const original = Platform.OS
  beforeEach(() => jest.clearAllMocks())
  afterAll(() => setOS(original as 'ios'))

  it('iOS: light tap for buttons, selection tick for tabs, medium for the add button', () => {
    setOS('ios')
    pressHaptic('button')
    pressHaptic('tab')
    pressHaptic('primary')
    expect(Haptics.impactAsync).toHaveBeenNthCalledWith(1, 'light')
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1)
    expect(Haptics.impactAsync).toHaveBeenNthCalledWith(2, 'medium')
    expect(Haptics.performAndroidHapticsAsync).not.toHaveBeenCalled()
  })

  it('Android: system key, segment tick and confirm feels', () => {
    setOS('android')
    pressHaptic('button')
    pressHaptic('tab')
    pressHaptic('primary')
    expect(Haptics.performAndroidHapticsAsync).toHaveBeenNthCalledWith(1, 'virtual-key')
    expect(Haptics.performAndroidHapticsAsync).toHaveBeenNthCalledWith(2, 'segment-tick')
    expect(Haptics.performAndroidHapticsAsync).toHaveBeenNthCalledWith(3, 'confirm')
    expect(Haptics.impactAsync).not.toHaveBeenCalled()
  })

  it('never throws when the device has no haptics', async () => {
    setOS('ios')
    ;(Haptics.impactAsync as jest.Mock).mockReturnValueOnce(Promise.reject(new Error('unavailable')))
    expect(() => PressHaptics.button()).not.toThrow()
    await Promise.resolve()
  })
})
