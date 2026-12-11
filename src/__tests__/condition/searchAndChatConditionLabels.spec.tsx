import React from 'react'
import * as fs from 'fs'
import * as path from 'path'
import { render } from '@testing-library/react-native'
import { ListingBanner } from '../../components/chat/ListingBanner'
import { buildSearchActiveChips } from '../../screens/search/searchActiveChips'
import { SEARCH_CONDITION_OPTIONS } from '../../screens/search/components/SearchFiltersSheet'

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'Light' },
}))

jest.mock('@expo/vector-icons', () => {
  const React = require('react')
  const { Text } = require('react-native')
  return {
    Ionicons: (props: Record<string, unknown>) => React.createElement(Text, props, props.name),
  }
})

const conditionChip = (condition: string) =>
  buildSearchActiveChips({ category: 'cars', condition }).find((chip) => chip.key === 'condition')?.label

const optionLabel = (value: string) => SEARCH_CONDITION_OPTIONS.find((option) => option.value === value)?.label

describe('search chips and chat banner read one condition table', () => {
  it('offers All first, then new, like new and used, in the search filter', () => {
    expect(SEARCH_CONDITION_OPTIONS).toEqual([
      { value: 'ALL', label: 'الكل' },
      { value: 'NEW', label: 'جديد' },
      { value: 'LIKE_NEW', label: 'شبه جديد' },
      { value: 'USED', label: 'مستعمل' },
    ])
  })

  it.each(['NEW', 'LIKE_NEW', 'USED'])('the %s chip uses the same word as the filter option', (code) => {
    expect(conditionChip(code)).toBe(`الحالة: ${optionLabel(code)}`)
  })

  it('shows an unknown code as it came', () => {
    expect(conditionChip('REFURBISHED')).toBe('الحالة: REFURBISHED')
  })

  it('does not read object built-ins as a word', () => {
    expect(conditionChip('toString')).toBe('الحالة: toString')
  })

  it.each([
    ['NEW', 'جديد'],
    ['LIKE_NEW', 'شبه جديد'],
    ['USED', 'مستعمل'],
  ] as const)('the chat banner shows %s as %s when there is no year', async (code, word) => {
    const view = await render(
      <ListingBanner
        listing={{ id: 'l-1', title: 'إعلان', price: 100, condition: code, governorate: 'مسقط' }}
        entityType="SPARE_PART"
        onPress={jest.fn()}
      />,
    )
    expect(view.getByText(`${word} · مسقط`)).toBeTruthy()
  })

  it('the chat banner shows the year instead of the condition when it has one', async () => {
    const view = await render(
      <ListingBanner
        listing={{ id: 'l-1', title: 'إعلان', price: 100, condition: 'USED', year: 2020 }}
        entityType="LISTING"
        onPress={jest.fn()}
      />,
    )
    expect(view.getByText('2020')).toBeTruthy()
    expect(view.queryByText(/مستعمل/)).toBeNull()
  })

  it('no search or chat file keeps its own copy of the condition words', () => {
    const root = path.resolve(__dirname, '../..')
    const files = [
      'components/chat/ListingBanner.tsx',
      'screens/search/searchActiveChips.ts',
      'screens/search/components/SearchFiltersSheet.tsx',
    ]
    for (const rel of files) {
      const src = fs.readFileSync(path.join(root, rel), 'utf8')
      expect({ rel, ownCopy: /شبه جديد|'مستعمل'/.test(src) }).toEqual({ rel, ownCopy: false })
      expect({ rel, usesShared: /constants\/conditions'/.test(src) }).toEqual({ rel, usesShared: true })
    }
  })
})
