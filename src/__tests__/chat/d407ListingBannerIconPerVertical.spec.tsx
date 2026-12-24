import React from 'react'
import { render } from '@testing-library/react-native'
import { ListingBanner, listingBannerFallbackIcon } from '../../components/chat/ListingBanner'
import { GALLERY_CATEGORY_ICONS } from '../../constants/listing-detail/galleryCategory'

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

describe('D-407: ListingBanner per-vertical fallback icon', () => {
  it.each([
    ['LISTING', GALLERY_CATEGORY_ICONS.cars],
    ['car', GALLERY_CATEGORY_ICONS.cars],
    ['BUS_LISTING', GALLERY_CATEGORY_ICONS.buses],
    ['EQUIPMENT_LISTING', GALLERY_CATEGORY_ICONS.equipment],
    ['OPERATOR_LISTING', GALLERY_CATEGORY_ICONS.operators],
    ['SPARE_PART', GALLERY_CATEGORY_ICONS.parts],
    ['CAR_SERVICE', GALLERY_CATEGORY_ICONS.services],
    ['DRIVER_JOB', 'briefcase-outline'],
    ['JOB', 'briefcase-outline'],
    ['DRIVER_PROFILE', GALLERY_CATEGORY_ICONS.operators],
    ['EMPLOYER_PROFILE', GALLERY_CATEGORY_ICONS.operators],
    ['CARRIER_PROFILE', GALLERY_CATEGORY_ICONS.operators],
    ['USER', GALLERY_CATEGORY_ICONS.operators],
    ['TRANSPORT_REQUEST', 'document-text-outline'],
    ['PART_REQUEST', 'document-text-outline'],
    ['PARTS_REQUEST', 'document-text-outline'],
    ['SERVICE_REQUEST', 'document-text-outline'],
  ])('maps entityType=%s to icon=%s and renders it without car fallback for non-cars', async (entityType, expectedIcon) => {
    expect(listingBannerFallbackIcon(entityType)).toBe(expectedIcon)

    const view = await render(
      <ListingBanner
        listing={{ id: 'l-1', title: 'إعلان تجريبي', price: 1200 }}
        entityType={entityType}
        onPress={jest.fn()}
      />
    )

    const icon = view.getByTestId('listing-banner-fallback-icon')
    expect(icon.props.name).toBe(expectedIcon)

    const isCar = entityType === 'LISTING' || entityType === 'car'
    if (!isCar) {
      expect(icon.props.name).not.toBe('car-sport-outline')
    }

    await view.unmount()
  })

  it.each([null, undefined, '', 'UNKNOWN_TYPE'])('falls back to neutral pricetag-outline for %p', async (entityType) => {
    expect(listingBannerFallbackIcon(entityType)).toBe('pricetag-outline')

    const view = await render(
      <ListingBanner
        listing={{ id: 'l-2', title: 'إعلان غير معروف' }}
        entityType={entityType}
        onPress={jest.fn()}
      />
    )

    const icon = view.getByTestId('listing-banner-fallback-icon')
    expect(icon.props.name).toBe('pricetag-outline')
    expect(icon.props.name).not.toBe('car-sport-outline')

    await view.unmount()
  })

  it('renders image and hides fallback icon when listing has an image URL', async () => {
    const view = await render(
      <ListingBanner
        listing={{
          id: 'l-3',
          title: 'حافلة سياحية',
          price: 15000,
          images: [{ url: 'https://example.com/bus.jpg' }],
        }}
        entityType="BUS_LISTING"
        onPress={jest.fn()}
      />
    )

    expect(view.queryByTestId('listing-banner-fallback-icon')).toBeNull()
    expect(view.queryByTestId('listing-banner-fallback')).toBeNull()
    expect(view.getByText('15,000 ر.ع')).toBeTruthy()

    await view.unmount()
  })
})
