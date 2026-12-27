import * as fs from 'fs'
import * as path from 'path'
import { CONDITION_TYPES, getCarConditionLabel } from '../../constants/cars'
import { mapCarDetail } from '../../features/listing-detail/data/mappers/mapCarDetail'
import { carFieldRegistry } from '../../config/listing-detail/carFieldRegistry'
import type { CarDetailApi } from '../../types/carDetailApi.types'

const car = (condition: unknown) =>
  ({
    id: 'c1',
    title: 'سيارة',
    price: '100',
    currency: 'OMR',
    images: [],
    seller: { id: 'u1' },
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    condition,
  }) as unknown as CarDetailApi

const conditionField = carFieldRegistry.find((f) => f.id === 'condition')!

describe('car condition label: one table for the wizard, the header badge and the specs', () => {
  it.each(CONDITION_TYPES.map((c) => [c.value, c.label]))(
    '%s shows "%s" in the header badge and in the specs, as the wizard shows it',
    (code, label) => {
      expect(getCarConditionLabel(code)).toBe(label)
      expect(mapCarDetail(car(code)).conditionLabel).toBe(label)
      expect(conditionField.format(car(code))).toBe(label)
    },
  )

  it('a car listed as "شبه جديد" never shows the code LIKE_NEW in the header badge', () => {
    expect(mapCarDetail(car('LIKE_NEW')).conditionLabel).toBe('شبه جديد')
  })

  it('reads lower case and spaces the same way', () => {
    expect(getCarConditionLabel(' like_new ')).toBe('شبه جديد')
  })

  it('an unknown code is shown as it came, and nothing gives nothing', () => {
    expect(getCarConditionLabel('RESTORED')).toBe('RESTORED')
    expect(getCarConditionLabel('')).toBeUndefined()
    expect(getCarConditionLabel(null)).toBeUndefined()
    expect(mapCarDetail(car(undefined)).conditionLabel).toBeUndefined()
  })

  it('the car detail code keeps no condition table of its own', () => {
    const root = path.resolve(__dirname, '../..')
    for (const rel of ['features/listing-detail/data/mappers/mapCarDetail.ts', 'config/listing-detail/carFieldRegistry.ts']) {
      const src = fs.readFileSync(path.join(root, rel), 'utf8')
      expect({ rel, ownTable: /CONDITION_MAP|'جديد'|'مستعمل'/.test(src) }).toEqual({ rel, ownTable: false })
    }
  })
})
