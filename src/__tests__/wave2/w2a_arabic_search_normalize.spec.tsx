import React from 'react'
import { render, fireEvent } from '@testing-library/react-native'
import { normalizeArabic, matchesArabicQuery } from '../../utils/arabicNormalize'
import { PickSheet } from '../../components/ui/PickSheet'

describe('Wave 2a (2.5 / F-04): Client-Side Arabic Search Normalization', () => {
  it('normalizeArabic normalizes alef variants, teh marbuta, alif maksura, tashkeel, tatweel, and Arabic/Persian digits', () => {
    expect(normalizeArabic('أودي')).toBe('اودي')
    expect(normalizeArabic('إلنترا')).toBe('النترا')
    expect(normalizeArabic('آكسنت')).toBe('اكسنت')
    expect(normalizeArabic('مَـازْدَا')).toBe('مازدا')
    expect(normalizeArabic('سيارة')).toBe('سياره')
    expect(normalizeArabic('مرمى')).toBe('مرمي')
    expect(normalizeArabic('٢٠٢٤ / ۱۴۰۳')).toBe('2024 / 1403')
    expect(normalizeArabic('  تويوتا CAMRY  ')).toBe('تويوتا camry')
  })

  it('matchesArabicQuery matches "اودي" against "أودي" and supports aliases', () => {
    expect(matchesArabicQuery('أودي', 'اودي')).toBe(true)
    expect(matchesArabicQuery('الباطنة', 'الباطنه')).toBe(true)
    expect(matchesArabicQuery('تويوتا', 'toyota', 'Toyota')).toBe(true)
    expect(matchesArabicQuery('تويوتا', 'نيسان')).toBe(false)
    expect(matchesArabicQuery('أودي', '   ')).toBe(true)
  })

  it('PickSheet matches "أودي" when user types "اودي"', async () => {
    const items = [
      { id: 'audi', label: 'أودي' },
      { id: 'toyota', label: 'تويوتا' },
    ]
    const { getByTestId, queryByText } = await render(
      <PickSheet testID="brands" isOpen title="اختر الماركة" items={items} onClose={jest.fn()} onPick={jest.fn()} searchPlaceholder="ابحث هنا..." />
    )
    await fireEvent.changeText(getByTestId('pick-search'), 'اودي')
    expect(queryByText('أودي')).toBeTruthy()
    expect(queryByText('تويوتا')).toBeNull()
  })
})
