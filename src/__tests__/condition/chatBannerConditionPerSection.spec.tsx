import React from 'react'
import { render } from '@testing-library/react-native'
import { ListingBanner } from '../../components/chat/ListingBanner'
import { mapEntityToBannerListing } from '../../utils/chatEntityCard'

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

async function renderBanner(entityType: string | undefined, condition: string) {
  return render(
    <ListingBanner
      listing={{ id: 'l-1', title: 'إعلان', price: 100, condition, governorate: 'مسقط' }}
      entityType={entityType}
      onPress={jest.fn()}
    />,
  )
}

describe('the chat banner uses the condition words of the listing’s own section', () => {
  it.each([
    ['LISTING', 'NEW', 'جديد'],
    ['LISTING', 'LIKE_NEW', 'شبه جديد'],
    ['LISTING', 'USED', 'مستعمل'],
    ['BUS_LISTING', 'NEW', 'جديد'],
    ['BUS_LISTING', 'USED', 'مستعمل'],
    ['SPARE_PART', 'NEW', 'جديد'],
    ['SPARE_PART', 'USED', 'مستعمل'],
    ['SPARE_PART', 'REFURBISHED', 'مجدد'],
    ['EQUIPMENT_LISTING', 'NEW', 'جديدة'],
    ['EQUIPMENT_LISTING', 'LIKE_NEW', 'شبه جديدة'],
    ['EQUIPMENT_LISTING', 'USED', 'مستعملة'],
    ['EQUIPMENT_LISTING', 'GOOD', 'تحتاج صيانة بسيطة'],
    ['EQUIPMENT_LISTING', 'FAIR', 'حالة متوسطة'],
    ['EQUIPMENT_LISTING', 'POOR', 'للصيانة أو قطع غيار'],
  ])('%s with %s shows %s', async (entityType, code, word) => {
    const view = await renderBanner(entityType, code)
    expect(view.getByText(`${word} · مسقط`)).toBeTruthy()
  })

  it('a chat with no section, the old car chats, keeps the car words', async () => {
    const view = await renderBanner(undefined, 'USED')
    expect(view.getByText('مستعمل · مسقط')).toBeTruthy()
  })

  it('reads the section from the listing when the chat does not pass one', async () => {
    const view = await render(
      <ListingBanner
        listing={{ id: 'l-1', title: 'إعلان', price: 100, entityType: 'EQUIPMENT_LISTING', condition: 'NEW', governorate: 'مسقط' }}
        onPress={jest.fn()}
      />,
    )
    expect(view.getByText('جديدة · مسقط')).toBeTruthy()
  })

  it.each([
    ['SPARE_PART', 'LIKE_NEW'],
    ['BUS_LISTING', 'LIKE_NEW'],
    ['LISTING', 'REFURBISHED'],
    ['EQUIPMENT_LISTING', 'REFURBISHED'],
    ['OPERATOR_LISTING', 'NEW'],
    ['CAR_SERVICE', 'NEW'],
  ])('%s with %s shows no condition word, only the place', async (entityType, code) => {
    const view = await renderBanner(entityType, code)
    expect(view.getByText('مسقط')).toBeTruthy()
  })
})

describe('the chat banner keeps every condition the listing really has', () => {
  it.each([
    ['SPARE_PART', 'REFURBISHED'],
    ['EQUIPMENT_LISTING', 'GOOD'],
    ['EQUIPMENT_LISTING', 'POOR'],
  ])('%s keeps %s', (entityType, code) => {
    expect(mapEntityToBannerListing(entityType, 'x-1', { title: 'إعلان', condition: code })?.condition).toBe(code)
  })

  it('an equipment chat shows the equipment word for a condition only equipment has', async () => {
    const listing = mapEntityToBannerListing('EQUIPMENT_LISTING', 'e-1', {
      title: 'حفار',
      price: 9000,
      condition: 'GOOD',
      governorate: 'صحار',
    })
    if (!listing) throw new Error('mapper returned null')
    const view = await render(<ListingBanner listing={listing} entityType="EQUIPMENT_LISTING" onPress={jest.fn()} />)
    expect(view.getByText('تحتاج صيانة بسيطة · صحار')).toBeTruthy()
  })
})
