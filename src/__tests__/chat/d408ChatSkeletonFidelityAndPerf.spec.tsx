import fs from 'fs'
import path from 'path'
import React from 'react'
import { Animated, StyleSheet } from 'react-native'
import { render } from '@testing-library/react-native'
import { ChatSkeleton } from '../../components/chat/ChatSkeleton'
import { ChatListSkeleton } from '../../components/chat/ChatListSkeleton'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import * as reducedMotionMod from '../../utils/listing-detail/useAppReducedMotion'

function flattenStyle(style: unknown): Record<string, unknown> {
  if (!style) return {}
  return (StyleSheet.flatten(style as never) as Record<string, unknown>) ?? {}
}

describe('D-408: ChatSkeleton & ChatListSkeleton fidelity and native-driver perf', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('contains zero useNativeDriver: false and zero raw hex colors in both skeleton files', () => {
    const repoRoot = path.resolve(__dirname, '../../..')
    const files = [
      path.join(repoRoot, 'src', 'components', 'chat', 'ChatSkeleton.tsx'),
      path.join(repoRoot, 'src', 'components', 'chat', 'ChatListSkeleton.tsx'),
    ]
    for (const file of files) {
      const src = fs.readFileSync(file, 'utf8')
      expect(src).not.toMatch(/useNativeDriver\s*:\s*false/)
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}/)
    }
  })

  it('aligns own and peer skeleton bubbles identically to MessageBubble with real tokens and radius', async () => {
    jest.spyOn(reducedMotionMod, 'useAppReducedMotion').mockReturnValue(true)
    const view = await render(<ChatSkeleton />)

    const containerStyle = flattenStyle(view.getByTestId('chat-skeleton').props.style)
    expect(containerStyle.paddingHorizontal).toBe(Spacing.space4)
    expect(containerStyle.paddingTop).toBe(Spacing.space4)

    // Index 0 is peer (isOwn: false), index 1 is own (isOwn: true)
    const peerRowStyle = flattenStyle(view.getByTestId('chat-skeleton-row-0').props.style)
    const ownRowStyle = flattenStyle(view.getByTestId('chat-skeleton-row-1').props.style)
    expect(peerRowStyle.alignItems).toBe('flex-end')
    expect(ownRowStyle.alignItems).toBe('flex-start')

    const peerBubbleStyle = flattenStyle(view.getByTestId('chat-skeleton-bubble-0').props.style)
    const ownBubbleStyle = flattenStyle(view.getByTestId('chat-skeleton-bubble-1').props.style)
    expect(peerBubbleStyle.backgroundColor).toBe(Colors.white)
    expect(peerBubbleStyle.borderColor).toBe(Colors.border)
    expect(peerBubbleStyle.borderRadius).toBe(14)

    expect(ownBubbleStyle.backgroundColor).toBe(Colors.chatOwnBubbleBg)
    expect(ownBubbleStyle.borderRadius).toBe(14)

    await view.unmount()
  })

  it('runs native-driver loop and stops animation on unmount for both skeletons', async () => {
    jest.spyOn(reducedMotionMod, 'useAppReducedMotion').mockReturnValue(false)
    const timingSpy = jest.spyOn(Animated, 'timing')
    const stopMock = jest.fn()
    const loopSpy = jest.spyOn(Animated, 'loop').mockReturnValue({
      start: jest.fn(),
      stop: stopMock,
      reset: jest.fn(),
    })

    const roomSkeleton = await render(<ChatSkeleton />)
    expect(loopSpy).toHaveBeenCalledTimes(1)
    for (const call of timingSpy.mock.calls) {
      expect(call[1].useNativeDriver).toBe(true)
    }
    await roomSkeleton.unmount()
    expect(stopMock).toHaveBeenCalledTimes(1)

    stopMock.mockClear()
    loopSpy.mockClear()
    timingSpy.mockClear()

    const listSkeleton = await render(<ChatListSkeleton />)
    expect(loopSpy).toHaveBeenCalledTimes(1)
    for (const call of timingSpy.mock.calls) {
      expect(call[1].useNativeDriver).toBe(true)
    }
    await listSkeleton.unmount()
    expect(stopMock).toHaveBeenCalledTimes(1)
  })

  it('renders static without starting Animated.loop when reduced motion is enabled', async () => {
    jest.spyOn(reducedMotionMod, 'useAppReducedMotion').mockReturnValue(true)
    const loopSpy = jest.spyOn(Animated, 'loop')

    const roomSkeleton = await render(<ChatSkeleton />)
    const listSkeleton = await render(<ChatListSkeleton />)
    expect(loopSpy).not.toHaveBeenCalled()

    await roomSkeleton.unmount()
    await listSkeleton.unmount()
  })
})
