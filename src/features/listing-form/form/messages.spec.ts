import { sectionMessages } from './messages'

describe('a value over its limit', () => {
  const say = sectionMessages('operators', { form: { certifications: 'أضف رخصة' }, fallbacks: {} })
  const parts = sectionMessages('parts', { form: {}, fallbacks: { partNumber: 'رقم القطعة غير صالح' } })

  it('is told the limit, for a list entry and for a text', () => {
    expect(say('certifications', 'TOO_LONG')).toBe('كل عنصر يجب ألا يتجاوز 50 حرفاً')
    expect(parts('partNumber', 'TOO_LONG')).toBe('النص يجب ألا يتجاوز 50 حرفاً')
  })

  it('keeps the field’s own words for every other error', () => {
    expect(say('certifications', 'REQUIRED')).toBe('أضف رخصة')
    expect(parts('partNumber', 'INVALID_FORMAT')).toBe('رقم القطعة غير صالح')
  })

  it('keeps a field’s own sentence about its length', () => {
    expect(say('title', 'TOO_LONG')).toMatch(/^يجب ألا يتجاوز العنوان/)
  })
})
