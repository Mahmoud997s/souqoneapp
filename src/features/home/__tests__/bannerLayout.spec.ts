import { HOME_BANNERS } from '../../../constants/homeBanners'
import { HOME } from '../homeTokens'
import { bannerLayout } from '../utils/bannerLayout'

const { person, height, side } = HOME.banner
/** The widest of the people. */
const PERSON = Math.max(...HOME_BANNERS.map((banner) => person.height * banner.person.ratio))

describe('where a banner puts its parts', () => {
  it('is the approved drawing on a card of its size', () => {
    expect(bannerLayout(384)).toMatchObject({ scene: { width: 384, height: 116, top: 0, end: -0 }, personMiddle: 77 })
  })

  it('moves the person of a narrower card towards the edge, for the words', () => {
    const wide = bannerLayout(384)
    const narrow = bannerLayout(321)
    expect(narrow.personMiddle).toBeLessThan(wide.personMiddle - 10)
    expect(wide.wordsRoom - narrow.wordsRoom).toBeLessThan(384 - 321 - 10)
  })

  it.each([285, 321, 335, 384, 393, 686])('on a card %i wide', (width) => {
    const { scene, personMiddle, wordsRoom } = bannerLayout(width)
    // The person stands inside the card, in the middle of the picture's rings.
    expect(personMiddle).toBeGreaterThanOrEqual(PERSON / 2)
    expect(personMiddle).toBeCloseTo(scene.end + (77 / 384) * scene.width)
    // The words and the widest person, side by side, fit in the card, and a title still has room for a line.
    expect(side + wordsRoom + personMiddle).toBeLessThan(width)
    expect(wordsRoom - PERSON / 2).toBeGreaterThan(110)
    // The picture covers the whole card.
    expect(scene.end).toBeLessThanOrEqual(0)
    expect(scene.end + scene.width).toBeGreaterThanOrEqual(width)
    expect(scene.top).toBeLessThanOrEqual(0)
    expect(scene.top + scene.height).toBeGreaterThanOrEqual(height)
  })
})
