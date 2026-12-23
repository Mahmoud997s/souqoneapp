import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { chatApi } from '../../../api/chat'
import { loginRoute } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'
import { CardQuickChatButton } from '../CardQuickChatButton'

const mockRouter = { push: jest.fn() }
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, router: { push: jest.fn() } }))
jest.mock('../../../api/chat', () => ({ chatApi: { createRoom: jest.fn() } }))

const signIn = (isLoggedIn: boolean) =>
  useAuthStore.setState({
    user: isLoggedIn ? ({ id: 'viewer-1' } as ReturnType<typeof useAuthStore.getState>['user']) : null,
    isLoggedIn,
  })

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(chatApi.createRoom).mockResolvedValue({ data: { id: 'room-1' } } as never)
})

it('opens a chat about the listing', async () => {
  signIn(true)
  await render(<CardQuickChatButton entityType="LISTING" entityId="car-7" />)
  await fireEvent.press(screen.getByRole('button', { name: 'محادثة' }))
  expect(chatApi.createRoom).toHaveBeenCalledWith({ entityType: 'LISTING', entityId: 'car-7' })
})

it('sends a guest to sign in and back to the listing, with no chat started', async () => {
  signIn(false)
  await render(<CardQuickChatButton entityType="LISTING" entityId="car-7" />)
  await fireEvent.press(screen.getByRole('button', { name: 'محادثة' }))
  expect(mockRouter.push).toHaveBeenCalledWith(loginRoute('/cars/car-7'))
  expect(chatApi.createRoom).not.toHaveBeenCalled()
})
