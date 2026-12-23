import { whiteBarGap, whiteBarSpace } from '../../constants/whiteBar'

describe('the room the bottom bar takes', () => {
  it.each([
    ['an iPhone with a home line', 34, 'ios', 26],
    ['an iPhone with a home button', 0, 'ios', 26],
    ['Android with gestures', 24, 'android', 26],
    ['Android with its three buttons', 48, 'android', 48],
  ])('%s: the gap under it', (_phone, inset, platform, gap) => {
    expect(whiteBarGap(inset, platform)).toBe(gap)
  })

  it('is the gap, the bar and the fade above it', () => {
    expect(whiteBarSpace(34, 'ios')).toBe(26 + 68 + 28)
    expect(whiteBarSpace(48, 'android')).toBe(48 + 68 + 28)
  })
})
