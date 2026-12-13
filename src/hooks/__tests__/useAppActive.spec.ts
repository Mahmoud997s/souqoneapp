import { AppState } from 'react-native'
import { act, renderHook } from '@testing-library/react-native'
import { useAppActive } from '../useAppActive'

describe('useAppActive', () => {
  it('follows the app going to the background and back, and stops listening on unmount', async () => {
    let listener: (s: string) => void = () => undefined
    const remove = jest.fn()
    Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true })
    const add = jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, fn: any) => {
      listener = fn
      return { remove }
    }) as any)

    const { result, unmount } = await renderHook(() => useAppActive())
    expect(result.current).toBe(true)

    await act(async () => listener('background'))
    expect(result.current).toBe(false)

    await act(async () => listener('active'))
    expect(result.current).toBe(true)

    await unmount()
    expect(remove).toHaveBeenCalledTimes(1)
    add.mockRestore()
  })
})
