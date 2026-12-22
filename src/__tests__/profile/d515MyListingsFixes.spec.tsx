import React from 'react'
import { StyleSheet } from 'react-native'
import { render } from '@testing-library/react-native'
import { MyListingsVisualFilters } from '../../components/profile/MyListingsVisualFilters'
import { MyListingSectionSlider } from '../../components/profile/my-listings/MyListingSectionSlider'
import { PublicProfileTabs } from '../../components/profile/public-profile/PublicProfileTabs'

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
}))

jest.mock('../../components/profile/my-listings/MyListingOwnerCard', () => ({
  MyListingOwnerCard: () => null,
}))

describe('D-515 G5 My Listings fixes (N16, N17)', () => {
  it('N16: hides end SeeAll card and pager dots when section has only 1 item, shows them when >1 items', async () => {
    const baseItem = {
      id: 'car-1',
      entityType: 'car' as const,
      title: 'كامري 2023',
      status: 'ACTIVE',
      rawStatus: 'ACTIVE',
      raw: {},
    }
    const config = {
      categoryId: 'cars',
      entityType: 'car' as const,
      title: 'السيارات',
      icon: 'car-outline' as const,
    }

    const single = await render(
      <MyListingSectionSlider
        config={config}
        items={[baseItem as never]}
        onSelectCategory={jest.fn()}
        onView={jest.fn()}
        onEdit={jest.fn()}
        onDelete={jest.fn()}
        isEditSupported={() => true}
      />
    )
    expect(single.queryByText('جميع إعلانات السيارات')).toBeNull()
    expect(single.queryByTestId('horizontal-scroll-dots')).toBeNull()

    const multi = await render(
      <MyListingSectionSlider
        config={config}
        items={[baseItem as never, { ...baseItem, id: 'car-2' } as never]}
        onSelectCategory={jest.fn()}
        onView={jest.fn()}
        onEdit={jest.fn()}
        onDelete={jest.fn()}
        isEditSupported={() => true}
      />
    )
    expect(multi.getByText('جميع إعلانات السيارات')).toBeTruthy()
  })

  it('N17: MyListingsVisualFilters renders 7 segmented tabs (الكل 0.8 + 6 verticals 1.0, 12pt/13pt) sharing PublicProfileTabs style', async () => {
    const screen = await render(
      <MyListingsVisualFilters
        activeCategory="all"
        activeSubFilter="all"
        onSelectCategory={jest.fn()}
        onSelectSubFilter={jest.fn()}
        counts={{ all: 8, cars: 3, buses: 1, equipment: 1, parts: 1, services: 1, operators: 1 }}
      />
    )

    expect(screen.getByTestId('my-listings-category-tabs')).toBeTruthy()
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(7)
    expect(StyleSheet.flatten(tabs[0].props.style).flex).toBe(0.8)
    expect(StyleSheet.flatten(tabs[1].props.style).flex).toBe(1)

    const label = screen.getByText('معدات ثقيلة')
    expect(StyleSheet.flatten(label.props.style).fontSize).toBe(12)
    expect(label.props.adjustsFontSizeToFit).toBe(true)

    const countLabel = screen.getByText('8')
    expect(StyleSheet.flatten(countLabel.props.style).fontSize).toBe(13)

    // Status chips row stays intact below
    expect(screen.getByText('جميع الإعلانات')).toBeTruthy()
    expect(screen.getByText('نشط')).toBeTruthy()
    expect(screen.getByText('مسودة')).toBeTruthy()
    expect(screen.getByText('مؤرشف')).toBeTruthy()
  })

  it('N17: PublicProfileTabs continues to render 5 tabs cleanly via shared GlassSegmentedTabs', async () => {
    const screen = await render(
      <PublicProfileTabs
        counts={{ listings: 2, busListings: 1, equipmentListings: 0, spareParts: 4, carServices: 1, operatorListings: 0, driverJobs: 0 }}
        selected="car"
        onSelect={jest.fn()}
      />
    )
    expect(screen.getByTestId('public-profile-tabs')).toBeTruthy()
    expect(screen.getAllByRole('tab')).toHaveLength(5)
    expect(StyleSheet.flatten(screen.getByText('قطع الغيار').props.style).fontSize).toBe(11)
    expect(StyleSheet.flatten(screen.getByText('4').props.style).fontSize).toBe(11)
  })
})
