import { PERSON_BANNER } from '../../../components/ui/personBannerLayout'
import { Typography } from '../../../constants/typography'
import { HOME } from '../homeTokens'

/** The numbers of the home's drawing. */
describe('the sizes of the home', () => {
  it('the header', () => {
    expect(HOME.side).toBe(16)
    expect(HOME.header).toMatchObject({ top: 6, bottom: 7, nameWidth: 89, nameHeight: 25, nameGap: 10, placeText: Typography.label.bold, button: 48 })
  })

  it('the rings', () => {
    expect(HOME.rings).toMatchObject({ size: 66, edge: 2, icon: 27, label: Typography.small.bold, gap: 10, after: 16 })
  })

  it('the banners', () => {
    expect(HOME.banner.widthShare * 430).toBeCloseTo(384)
    expect(PERSON_BANNER).toMatchObject({ height: 116, radius: 20, title: Typography.heading.heavy, text: Typography.small.regular, action: 32 })
    expect(HOME.banner).toMatchObject({ dot: 6, dotShown: 20, after: 20 })
  })

  it('the grid', () => {
    expect(HOME.grid.large).toMatchObject({ height: 90, radius: 20, gap: 10, label: Typography.lead.heavy })
    expect(HOME.grid.small).toMatchObject({ height: 70, radius: 16, gap: 8, label: Typography.label.bold })
    expect(HOME.grid.after).toBe(22)
  })

  it('the parts above the feed', () => {
    expect(HOME.block).toMatchObject({ title: Typography.heading.heavy, seeAll: Typography.label.bold })
    expect(HOME.quickPicks).toMatchObject({ gap: 14, after: 26 })
    expect(HOME.nearby).toEqual({ gap: 14, after: 22 })
    expect(HOME.operators).toMatchObject({ gap: 10, after: 22 })
    expect(HOME.brands).toMatchObject({ box: 62, radius: 18, gap: 20, label: Typography.small.bold, after: 24 })
  })

  it('the feed', () => {
    expect(HOME.feed).toMatchObject({ rowGap: 14 })
  })

  it('the filters, the bars and the new ads', () => {
    expect(HOME.filters).toMatchObject({ paddingX: 16, paddingY: 4, text: Typography.label.bold, gap: 8 })
    expect(HOME.stickyBar).toMatchObject({ height: 54, categoriesFrom: 160, slideMs: 220 })
    expect(HOME.newAds).toMatchObject({ top: 14, text: Typography.small.heavy })
    expect(HOME.loadMoreAt).toBe(500)
  })
})
