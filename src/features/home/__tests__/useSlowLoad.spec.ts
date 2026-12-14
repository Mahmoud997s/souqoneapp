import { act, renderHook } from '@testing-library/react-native'
import { SLOW_LOAD_MS, useSlowLoad } from '../hooks/useSlowLoad'

describe('useSlowLoad (7: slow network)', () => {
  it('turns on only after a long load and off when it ends', async () => {
    jest.useFakeTimers()
    try {
      const { result, rerender } = await renderHook(({ loading }: { loading: boolean }) => useSlowLoad(loading), { initialProps: { loading: true } })
      expect(result.current).toBe(false)
      await act(async () => {
        jest.advanceTimersByTime(SLOW_LOAD_MS)
      })
      expect(result.current).toBe(true)
      await rerender({ loading: false })
      expect(result.current).toBe(false)
    } finally {
      jest.useRealTimers()
    }
  })
})
