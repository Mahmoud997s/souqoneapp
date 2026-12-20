import { router } from 'expo-router'
import { routeForNotification, navigateFromNotification } from '../../utils/notificationRouter'

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
  },
}))

describe('notificationRouter (D-493 Part A)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('routes single report notification payload to /admin/reports/[id]', () => {
    expect(
      routeForNotification({ reportId: 'r1', targetType: 'USER', reason: 'x' })
    ).toEqual({
      pathname: '/admin/reports/[id]',
      params: { id: 'r1' },
    })
  })

  it('routes batched admin push payload with openCount > 1 to /admin/reports', () => {
    expect(routeForNotification({ reportId: 'r1', openCount: 3 })).toBe('/admin/reports')
  })

  it('preserves existing chat and listing routes', () => {
    expect(routeForNotification({ roomId: 'room-1' })).toEqual({ pathname: '/chat/[id]', params: { id: 'room-1' } })
    expect(routeForNotification({ conversationId: 'conv-2' })).toEqual({ pathname: '/chat/[id]', params: { id: 'conv-2' } })
    expect(routeForNotification({ entityType: 'ROOM', entityId: 'room-3' })).toEqual({ pathname: '/chat/[id]', params: { id: 'room-3' } })
    expect(routeForNotification({ entityType: 'LISTING', entityId: 'car-1' })).toEqual({ pathname: '/cars/[id]', params: { id: 'car-1' } })
    expect(routeForNotification({ entityType: 'BUS_LISTING', entityId: 'bus-1' })).toEqual({ pathname: '/buses/[id]', params: { id: 'bus-1' } })
  })

  it('does not push /profile/notifications when fallbackToList is false and no route matches', () => {
    navigateFromNotification(undefined, { fallbackToList: false })
    expect(router.push).not.toHaveBeenCalled()
  })

  it('still falls back to /profile/notifications by default (OS push tap behavior)', () => {
    navigateFromNotification(undefined)
    expect(router.push).toHaveBeenCalledTimes(1)
    expect(router.push).toHaveBeenCalledWith('/profile/notifications')
  })

  it('pushes report details even when fallbackToList is false', () => {
    navigateFromNotification(
      { reportId: 'r1', targetType: 'USER', reason: 'x' },
      { fallbackToList: false }
    )
    expect(router.push).toHaveBeenCalledTimes(1)
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/admin/reports/[id]',
      params: { id: 'r1' },
    })
  })
})
