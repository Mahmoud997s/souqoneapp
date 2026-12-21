import { Platform } from 'react-native'
import { Colors } from '../colors'
import { createShadow, NoShadow, Shadows, ShadowSpecs } from '../shadows'

const SPEC = { color: Colors.primaryDark, offsetY: 4, opacity: 0.05, radius: 10, elevation: 3 }

describe('createShadow', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('gives iOS a box shadow with the same offset, strength and blur as the layer shadow', () => {
    expect(createShadow(SPEC)).toEqual({
      boxShadow: [{ offsetX: 0, offsetY: 4, blurRadius: 20, spreadDistance: 0, color: 'rgba(25, 36, 53, 0.05)' }],
    })
  })

  it('keeps a see-through fill at the share of the opacity it cast before', () => {
    const style = createShadow({ ...SPEC, opacity: 0.1, fillOpacity: 0.5 })
    expect(style.boxShadow).toEqual([
      { offsetX: 0, offsetY: 4, blurRadius: 20, spreadDistance: 0, color: 'rgba(25, 36, 53, 0.05)' },
    ])
  })

  it('gives Android only its elevation, and the shadow color only where the old style tinted it', () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    expect(createShadow(SPEC)).toEqual({ elevation: 3 })
    expect(createShadow({ ...SPEC, tintAndroid: true })).toEqual({ shadowColor: Colors.primaryDark, elevation: 3 })
    expect(createShadow({ color: Colors.primaryDark, offsetY: 2, opacity: 0.3, radius: 3, tintAndroid: true })).toEqual({
      shadowColor: Colors.primaryDark,
    })
  })
})

describe('shared shadow levels', () => {
  it('builds one style for every level, once', () => {
    expect(Object.keys(Shadows).sort()).toEqual(Object.keys(ShadowSpecs).sort())
    for (const [level, spec] of Object.entries(ShadowSpecs)) {
      expect(Shadows).toHaveProperty([level], createShadow(spec))
    }
  })

  it('NoShadow clears a box shadow set earlier in the same style list', () => {
    expect(NoShadow).toEqual({ boxShadow: [] })
  })
})
