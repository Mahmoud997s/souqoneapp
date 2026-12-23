import { HOME } from '../homeTokens'

/** The numbers of his drawing, as the specification lists them (section 9.1). */
describe('the sizes of the home', () => {
  it('the header', () => {
    expect(HOME.side).toBe(16)
    expect(HOME.header).toMatchObject({ top: 6, bottom: 10, logo: 48, nameHeight: 29, placeText: 12.5, placeLine: 20, button: 48 })
  })

  it('the rings', () => {
    expect(HOME.rings).toMatchObject({ size: 66, edge: 3, white: 2.5, icon: 27, label: 12, gap: 10, after: 16 })
  })

  it('the banners', () => {
    expect(HOME.banner.widthShare * 430).toBeCloseTo(384)
    expect(HOME.banner).toMatchObject({ height: 116, radius: 20, title: 18, titleLine: 28, text: 12.5, textLine: 20, action: 40 })
    expect(HOME.banner).toMatchObject({ dot: 6, dotShown: 20, after: 20 })
  })

  it('the grid', () => {
    expect(HOME.grid.large).toMatchObject({ height: 90, radius: 20, gap: 10, label: 15 })
    expect(HOME.grid.small).toMatchObject({ height: 70, radius: 16, gap: 8, label: 12.5 })
    expect(HOME.grid.after).toBe(24)
  })

  it('the parts above the feed', () => {
    expect(HOME.block).toMatchObject({ title: 18, titleLine: 28, seeAll: 12.5 })
    expect(HOME.quickPicks).toMatchObject({ gap: 14, after: 26 })
    expect(HOME.nearby).toEqual({ gap: 12, after: 22 })
    expect(HOME.operators).toMatchObject({ gap: 10, after: 22 })
    expect(HOME.brands).toMatchObject({ box: 62, radius: 18, gap: 20, label: 12, after: 26 })
  })

  it('the feed', () => {
    expect(HOME.feed).toMatchObject({ rowGap: 14, pairGap: 10 })
  })

  it('the filters, the bars and the new ads', () => {
    expect(HOME.filters).toMatchObject({ paddingX: 16, paddingY: 6, text: 12.5, gap: 8 })
    expect(HOME.stickyBar).toMatchObject({ height: 54, categoriesFrom: 160, slideMs: 220 })
    expect(HOME.newAds).toMatchObject({ top: 14, text: 12 })
    expect(HOME.loadMoreAt).toBe(500)
  })
})
