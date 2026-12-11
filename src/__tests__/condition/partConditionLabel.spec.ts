import * as fs from 'fs'
import * as path from 'path'
import { PART_CONDITIONS } from '../../constants/parts'
import { mapPartDetailViewModel } from '../../screens/parts/mappers/partDetailViewModel'

const base = {
  id: 'p1',
  title: 'فحمات',
  partCategory: 'BRAKES',
  price: '10',
  currency: 'OMR',
  seller: { id: 's1' },
}

const labelOf = (condition: unknown) =>
  mapPartDetailViewModel({ ...base, condition } as never).conditionLabel

describe('part detail condition label comes from the part form options', () => {
  it.each(PART_CONDITIONS.map((c) => [c.id, c.label]))('%s shows the form label %p', (id, label) => {
    expect(labelOf(id)).toBe(label)
    expect(labelOf(String(id).toLowerCase())).toBe(label)
  })

  it('a missing condition still reads as used', () => {
    expect(labelOf(undefined)).toBe('مستعمل')
  })

  it('an unknown code is shown as it came', () => {
    expect(labelOf('SOMETHING_ELSE')).toBe('SOMETHING_ELSE')
  })

  it('the part detail mapper keeps no condition table of its own', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '../../screens/parts/mappers/partDetailViewModel.ts'),
      'utf8',
    )
    expect(source).not.toMatch(/COND_LABELS/)
  })
})
