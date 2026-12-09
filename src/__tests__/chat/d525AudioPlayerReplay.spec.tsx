import React from 'react'
import { render, fireEvent, act } from '@testing-library/react-native'
import { AudioPlayer } from '../../components/chat/AudioPlayer'

const mockCalls: string[] = []
const mockStatus: { current: Record<string, unknown> } = { current: {} }
const mockSeek: { current: () => Promise<void> } = { current: () => Promise.resolve() }
const mockToast = jest.fn()

jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({
    play: () => mockCalls.push('play'),
    pause: () => mockCalls.push('pause'),
    seekTo: (s: number) => {
      mockCalls.push(`seekTo(${s})`)
      return mockSeek.current()
    },
  }),
  useAudioPlayerStatus: () => mockStatus.current,
}))
jest.mock('../../store/toastStore', () => ({ toastService: { show: (a: unknown) => mockToast(a) } }))
jest.mock('../../utils/safeLog', () => ({ logError: jest.fn(), logInfo: jest.fn() }))

const LABEL = 'تشغيل الرسالة الصوتية'

async function press() {
  const view = await render(<AudioPlayer uri="https://x/y.m4a" isOwn />)
  await act(async () => {
    fireEvent.press(view.getByLabelText(LABEL))
  })
}

beforeEach(() => {
  mockCalls.length = 0
  mockToast.mockClear()
  mockSeek.current = () => Promise.resolve()
})

describe('AudioPlayer replay after the message finished (D-525)', () => {
  it('rewinds with seekTo(0) before play() when the message just finished', async () => {
    mockStatus.current = { playing: false, currentTime: 4.95, duration: 5, didJustFinish: true }
    await press()
    expect(mockCalls).toEqual(['seekTo(0)', 'play'])
  })

  it('rewinds when the time is a hair below the duration and didJustFinish is already false', async () => {
    mockStatus.current = { playing: false, currentTime: 4.9, duration: 5, didJustFinish: false }
    await press()
    expect(mockCalls).toEqual(['seekTo(0)', 'play'])
  })

  it('does not rewind a message that has not played yet or is paused mid-way', async () => {
    mockStatus.current = { playing: false, currentTime: 0, duration: 5, didJustFinish: false }
    await press()
    expect(mockCalls).toEqual(['play'])
    mockCalls.length = 0
    mockStatus.current = { playing: false, currentTime: 2, duration: 5, didJustFinish: false }
    await press()
    expect(mockCalls).toEqual(['play'])
  })

  it('waits for seekTo to finish before calling play()', async () => {
    let release: () => void = () => {}
    mockSeek.current = () => new Promise<void>((r) => { release = r })
    mockStatus.current = { playing: false, currentTime: 5, duration: 5, didJustFinish: true }
    const view = await render(<AudioPlayer uri="https://x/y.m4a" isOwn />)
    await act(async () => {
      fireEvent.press(view.getByLabelText(LABEL))
    })
    expect(mockCalls).toEqual(['seekTo(0)'])
    await act(async () => {
      release()
    })
    expect(mockCalls).toEqual(['seekTo(0)', 'play'])
  })

  it('shows an error toast and does not play when seekTo fails', async () => {
    mockSeek.current = () => Promise.reject(new Error('seek failed'))
    mockStatus.current = { playing: false, currentTime: 5, duration: 5, didJustFinish: true }
    await press()
    expect(mockCalls).toEqual(['seekTo(0)'])
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' }))
  })

  it('pauses when it is playing', async () => {
    mockStatus.current = { playing: true, currentTime: 1, duration: 5, didJustFinish: false }
    const view = await render(<AudioPlayer uri="https://x/y.m4a" isOwn />)
    await act(async () => {
      fireEvent.press(view.getByLabelText('إيقاف الصوت'))
    })
    expect(mockCalls).toEqual(['pause'])
  })
})
