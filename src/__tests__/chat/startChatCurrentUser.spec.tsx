/**
 * A guest opens a listing, taps chat, signs in, comes back to the same screen and taps chat again.
 * The chat header must name the seller, not the person who just signed in. The old code kept the
 * user id from the first render (no user), so it picked the first participant in the room, which
 * can be the signed-in user.
 */
import React from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { act, fireEvent, render, waitFor } from '@testing-library/react-native'
import { useListingContact } from '../../hooks/listing-detail/useListingContact'
import { chatApi } from '../../api/chat'
import { useAuthStore } from '../../store/authStore'
import type { User } from '../../types/auth.types'

const mockPush = jest.fn()
// expo-router's useRouter returns one module-level router object, the same on every render.
const mockRouter = { push: mockPush }
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }))
jest.mock('../../api/contact', () => ({ contactApi: { getContact: jest.fn() } }))
jest.mock('../../api/chat', () => ({ chatApi: { createRoom: jest.fn() } }))

function Harness() {
  const { chat } = useListingContact('LISTING', 'car-1', '/cars/car-1')
  return (
    <View>
      <TouchableOpacity testID="chat" onPress={chat}>
        <Text>chat</Text>
      </TouchableOpacity>
    </View>
  )
}

const buyer = { id: 'buyer-1', displayName: 'Buyer Name', avatarUrl: 'https://img/buyer.png' }
const seller = { id: 'seller-1', displayName: 'Seller Name', avatarUrl: 'https://img/seller.png' }

describe('start chat names the other person for the user signed in now', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.mocked(chatApi.createRoom).mockResolvedValue({
      data: { id: 'room-1', participants: [buyer, seller] },
    } as never)
  })

  it('uses the user who signed in after the screen opened', async () => {
    useAuthStore.setState({ isLoggedIn: false, user: null })
    const { getByTestId } = await render(<Harness />)

    await act(async () => {
      useAuthStore.setState({ isLoggedIn: true, user: { id: buyer.id } as User })
    })
    await fireEvent.press(getByTestId('chat'))

    await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1))
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/chat/[id]',
      params: { id: 'room-1', otherUserName: 'Seller Name', otherUserAvatar: 'https://img/seller.png' },
    })
  })

  it('uses the new user after an account switch on the same screen', async () => {
    useAuthStore.setState({ isLoggedIn: true, user: { id: seller.id } as User })
    const { getByTestId } = await render(<Harness />)

    await act(async () => {
      useAuthStore.setState({ isLoggedIn: true, user: { id: buyer.id } as User })
    })
    await fireEvent.press(getByTestId('chat'))

    await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1))
    expect(mockPush.mock.calls[0][0].params.otherUserName).toBe('Seller Name')
  })
})
