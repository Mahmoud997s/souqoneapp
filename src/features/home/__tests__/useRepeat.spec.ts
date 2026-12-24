import { act, renderHook } from '@testing-library/react-native'
import { useRepeat } from '../hooks/useRepeat'

const EVERY = 1000
const pass = (ms: number) => act(async () => jest.advanceTimersByTime(ms))

describe('useRepeat', () => {
  const run = jest.fn()
  const start = async (firstMs: number) => {
    const view = await renderHook(() => useRepeat(run, EVERY))
    view.result.current.startIn(firstMs)
    return view
  }

  beforeEach(() => {
    jest.useFakeTimers()
    run.mockClear()
  })
  afterEach(() => jest.useRealTimers())

  it('runs after the first wait, then every time', async () => {
    await start(300)
    await pass(299)
    expect(run).not.toHaveBeenCalled()
    await pass(1 + 2 * EVERY)
    expect(run).toHaveBeenCalledTimes(3)
  })

  it('has one timer however often it is started', async () => {
    const { result } = await start(300)
    result.current.startIn(500)
    await pass(500)
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('does nothing more once stopped', async () => {
    const { result } = await start(300)
    result.current.stop()
    await pass(5 * EVERY)
    expect(run).not.toHaveBeenCalled()
  })

  it('ends with the page it is on', async () => {
    const { unmount } = await start(300)
    await unmount()
    await pass(5 * EVERY)
    expect(run).not.toHaveBeenCalled()
  })
})
