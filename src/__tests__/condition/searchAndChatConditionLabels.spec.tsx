import React from 'react'
import * as fs from 'fs'
import * as path from 'path'
import { render } from '@testing-library/react-native'
import { ListingBanner } from '../../components/chat/ListingBanner'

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

describe('the chat banner reads the shared condition table', () => {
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
      'screens/search/searchConditions.ts',
    ]
    for (const rel of files) {
      const src = fs.readFileSync(path.join(root, rel), 'utf8')
      expect({ rel, ownCopy: /شبه جديد|'مستعمل'/.test(src) }).toEqual({ rel, ownCopy: false })
      expect({ rel, usesShared: /constants\/conditions'/.test(src) }).toEqual({ rel, usesShared: true })
    }
  })
})
