import { act, renderHook } from '@testing-library/react-native'
import { useHeaderSettle } from '../useHeaderSettle'
import { HEADER_SNAP } from '../../../features/home/utils/homeHeaderMotion'

describe('useHeaderSettle', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  it('moves a half-closed header to the nearer rest point once the page has stopped', async () => {
    const scrollTo = jest.fn()
    const scrollY = { value: HEADER_SNAP * 0.3 } as any
    const { result } = await renderHook(() => useHeaderSettle(scrollY, scrollTo))
    await act(() => result.current.settleSoon())
    await act(() => jest.advanceTimersByTime(200))
    expect(scrollTo).toHaveBeenCalledWith(0)
    scrollY.value = HEADER_SNAP * 0.8
    await act(() => result.current.settleSoon())
    await act(() => jest.advanceTimersByTime(200))
    expect(scrollTo).toHaveBeenLastCalledWith(HEADER_SNAP)
  })

  it('does nothing when a new drag starts first, or the header is already at rest', async () => {
    const scrollTo = jest.fn()
    const scrollY = { value: HEADER_SNAP * 0.5 } as any
    const { result } = await renderHook(() => useHeaderSettle(scrollY, scrollTo))
    await act(() => result.current.settleSoon())
    await act(() => result.current.cancelSettle())
    await act(() => jest.advanceTimersByTime(200))
    scrollY.value = HEADER_SNAP + 300
    await act(() => result.current.settleSoon())
    await act(() => jest.advanceTimersByTime(200))
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
