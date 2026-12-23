import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import MyListingsScreen from '../../../app/profile/my-listings'
import { NavVisibilityProvider } from '../../context/NavVisibilityContext'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'
import type { MyListingItem } from '../../types/my-listings.types'
import { myListing } from '../helpers/myListings'
import { makeAuthUser } from '../helpers/typedFixtures'

const mockItems: MyListingItem[] = []

jest.mock('expo-router', () => require('../helpers/mockExpoRouter').createExpoRouterMock({ router: { push: jest.fn() } }))
jest.mock('../../hooks/useAllMyListings', () => ({
  useAllMyListings: () => ({ items: mockItems, isLoading: false, refetch: jest.fn() }),
}))

const queryClient = new QueryClient()
const show = () =>
  render(
    <QueryClientProvider client={queryClient}>
      <NavVisibilityProvider>
        <MyListingsScreen />
      </NavVisibilityProvider>
    </QueryClientProvider>,
  )

describe('My listings screen', () => {
  beforeEach(() => {
    mockItems.splice(0, mockItems.length, myListing('cars', { title: 'تويوتا كامري' }))
  })

  it('opens the menu of the card that was pressed', async () => {
    useAuthStore.setState({ user: makeAuthUser({ id: 'u-1' }), isLoggedIn: true })
    const openMenu = jest.spyOn(toastService, 'showActionSheet').mockImplementation(() => undefined)
    await show()
    await fireEvent.press(screen.getByTestId('owner-menu'))
    expect(openMenu).toHaveBeenCalledWith(expect.objectContaining({ title: 'تويوتا كامري' }))
    expect(screen.queryByTestId('deletion-scheduled-banner')).toBeNull()
    openMenu.mockRestore()
  })

  it('says why the listings are hidden while the account waits to be deleted', async () => {
    useAuthStore.setState({
      user: makeAuthUser({ id: 'u-1', deletionScheduledAt: '2026-12-27T00:00:00.000Z' }),
      isLoggedIn: true,
    })
    await show()
    expect(screen.getByTestId('deletion-scheduled-banner')).toBeTruthy()
    expect(screen.getByText('مخفي مؤقتًا', { includeHiddenElements: true })).toBeTruthy()
  })
})
