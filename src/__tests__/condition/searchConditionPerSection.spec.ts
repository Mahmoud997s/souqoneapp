import { buildSearchActiveChips } from '../../screens/search/searchActiveChips'
import type { SearchTabId } from '../../screens/search/searchTypes'

const conditionChip = (category: SearchTabId, condition: string) =>
  buildSearchActiveChips({ category, condition }).find((chip) => chip.key === 'condition')?.label

describe('the search condition chip follows each section', () => {
  it.each([
    ['cars', 'NEW', 'الحالة: جديد'],
    ['cars', 'USED', 'الحالة: مستعمل'],
    ['cars', 'LIKE_NEW', 'الحالة: شبه جديد'],
    ['parts', 'NEW', 'الحالة: جديد'],
    ['parts', 'USED', 'الحالة: مستعمل'],
    ['parts', 'REFURBISHED', 'الحالة: مجدد'],
    ['equipment', 'NEW', 'الحالة: جديدة'],
    ['equipment', 'LIKE_NEW', 'الحالة: شبه جديدة'],
    ['equipment', 'USED', 'الحالة: مستعملة'],
    ['equipment', 'GOOD', 'الحالة: تحتاج صيانة بسيطة'],
    ['equipment', 'FAIR', 'الحالة: حالة متوسطة'],
    ['equipment', 'POOR', 'الحالة: للصيانة أو قطع غيار'],
    ['all', 'NEW', 'الحالة: جديد'],
    ['all', 'USED', 'الحالة: مستعمل'],
  ] as const)('%s + %s shows "%s"', (category, condition, label) => {
    expect(conditionChip(category, condition)).toBe(label)
  })

  it.each([
    ['parts', 'LIKE_NEW'],
    ['cars', 'REFURBISHED'],
    ['equipment', 'REFURBISHED'],
    ['all', 'LIKE_NEW'],
    ['all', 'REFURBISHED'],
    ['cars', 'toString'],
    ['buses', 'NEW'],
    ['operators', 'NEW'],
  ] as const)('%s + %s shows no condition chip, because the section has no such condition', (category, condition) => {
    expect(conditionChip(category, condition)).toBeUndefined()
  })
})
