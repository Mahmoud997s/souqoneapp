import { resolveMakeLabel, resolveMakes } from '../partMakes'

const catalog = [
  { id: 'cm9x7k2a0001', name: 'Subaru', nameAr: 'سوبارو', slug: 'subaru' },
  { id: 'cm9x7k2a0002', name: 'Peugeot', nameAr: '  ', slug: 'peugeot' },
  { id: 7, name: 'Skoda', nameAr: null, slug: 'skoda' },
]

describe('resolveMakeLabel', () => {
  it('returns the Arabic name of an API brand', () => {
    expect(resolveMakeLabel('cm9x7k2a0001', catalog)).toBe('سوبارو')
  })

  it('uses the English name when nameAr is empty or missing', () => {
    expect(resolveMakeLabel('cm9x7k2a0002', catalog)).toBe('Peugeot')
    expect(resolveMakeLabel('7', catalog)).toBe('Skoda')
  })

  it('matches a brand by name (case-insensitive) before slug', () => {
    const withSpace = [
      { id: 'cm9x7k2a0009', name: 'Mercedes Benz', nameAr: 'مرسيدس بنز', slug: 'mercedes-benz' },
    ]
    expect(resolveMakeLabel('mercedes benz', withSpace)).toBe('مرسيدس بنز')
    expect(resolveMakeLabel('Mercedes Benz', withSpace)).toBe('مرسيدس بنز')
    expect(resolveMakeLabel('mercedes-benz', withSpace)).toBe('مرسيدس بنز')
  })

  it('matches a brand by slug when the stored value is a slug', () => {
    expect(resolveMakeLabel('Subaru', catalog)).toBe('سوبارو')
  })

  it('prefers the API catalog over the built-in list', () => {
    const custom = [{ id: 'toyota', name: 'Toyota', nameAr: 'تيوتا (API)', slug: 'toyota' }]
    expect(resolveMakeLabel('toyota', custom)).toBe('تيوتا (API)')
  })

  it('resolves popular makes without any catalog, ignoring case', () => {
    expect(resolveMakeLabel('toyota')).toBe('تويوتا')
    expect(resolveMakeLabel('LAND_ROVER', [])).toBe('لاند روفر')
  })

  it('returns the all-makes label, or a custom one', () => {
    expect(resolveMakeLabel('all')).toBe('متوافق مع الجميع')
    expect(resolveMakeLabel('all', [], { allLabel: 'متوافق مع جميع السيارات' })).toBe(
      'متوافق مع جميع السيارات'
    )
  })

  it('returns null for unknown, empty or nullish ids instead of the raw id', () => {
    expect(resolveMakeLabel('cm9x7k2a9999', catalog)).toBeNull()
    expect(resolveMakeLabel('', catalog)).toBeNull()
    expect(resolveMakeLabel(null, catalog)).toBeNull()
    expect(resolveMakeLabel(undefined)).toBeNull()
  })
})

describe('resolveMakes', () => {
  it('drops unknown ids and keeps ids and labels parallel and in order', () => {
    const out = resolveMakes(['nope', 'cm9x7k2a0001', 'nissan', 123456], catalog)
    expect(out.ids).toEqual(['cm9x7k2a0001', 'nissan'])
    expect(out.labels).toEqual(['سوبارو', 'نيسان'])
  })

  it('returns empty lists for an empty input', () => {
    expect(resolveMakes([], catalog)).toEqual({ ids: [], labels: [] })
  })
})
