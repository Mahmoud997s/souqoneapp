import React from 'react'
import { StyleSheet, View } from 'react-native'
import { act, fireEvent, render } from '@testing-library/react-native'
import { GlassActionSheetHost, GlassActionSheet } from '../../components/ui/GlassActionSheet'
import { computePopoverPlacement, measureViewAnchor } from '../../components/ui/popoverPlacement'
import { useToastStore, toastService } from '../../store/toastStore'
import { Colors } from '../../constants/colors'
import { ChatItemCard } from '../../components/chat/ChatItemCard'
import { MessageBubble } from '../../components/chat/MessageBubble'
import type { ChatRoom } from '../../types/listing.types'
import type { LocalMessage } from '../../hooks/useChatRoomLogic'

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'Light' },
}))

jest.mock('expo-audio', () => ({
  useAudioPlayer: jest.fn(() => ({ play: jest.fn(), pause: jest.fn(), seekTo: jest.fn() })),
  useAudioPlayerStatus: jest.fn(() => ({ playing: false, currentTime: 0, duration: 0 })),
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

function flattenStyle(style: unknown): Record<string, unknown> {
  if (!style) return {}
  return (StyleSheet.flatten(style as never) as Record<string, unknown>) ?? {}
}

type JsonNode = { type?: string; props?: Record<string, unknown>; children?: unknown[] }

function findNodes(
  node: unknown,
  predicate: (n: JsonNode) => boolean,
  acc: JsonNode[] = []
): JsonNode[] {
  if (!node || typeof node !== 'object') return acc
  if (Array.isArray(node)) {
    for (const item of node) findNodes(item, predicate, acc)
    return acc
  }
  const json = node as JsonNode
  if (predicate(json)) acc.push(json)
  if (Array.isArray(json.children)) {
    for (const child of json.children) findNodes(child, predicate, acc)
  }
  return acc
}

describe('D-400 Action Menu Popover & Solid-White Sheet', () => {
  beforeEach(() => {
    useToastStore.setState({
      current: null,
      queuedNotice: null,
      activeDecision: null,
      decisionQueue: [],
      activeSheet: null,
    })
  })

  describe('GlassActionSheetHost — Popover mode (anchor present)', () => {
    it('hides title, handle bar, and cancel button even if title/cancelLabel are passed', async () => {
      const onReply = jest.fn()
      const onDelete = jest.fn()

      const view = await render(<GlassActionSheetHost />)
      await act(async () => {
        toastService.showActionSheet({
          title: 'خيارات الرسالة',
          cancelLabel: 'إلغاء',
          anchor: { x: 40, y: 180, width: 180, height: 48, align: 'start' },
          options: [
            { text: 'رد', icon: 'arrow-undo-outline', onPress: onReply, style: 'default' },
            { text: 'حذف الرسالة', icon: 'trash-outline', onPress: onDelete, style: 'destructive' },
          ],
        })
      })

      expect(view.queryByText('خيارات الرسالة')).toBeNull()
      expect(view.queryByTestId('glass-action-sheet-cancel-btn')).toBeNull()
      expect(view.queryByTestId('glass-action-sheet-option-0')).toBeTruthy()
      expect(view.queryByTestId('glass-action-sheet-option-1')).toBeTruthy()

      const cardStyle = flattenStyle(view.getByTestId('glass-action-sheet').props.style)
      expect(cardStyle.backgroundColor).toBe(Colors.white)
      expect(cardStyle.borderColor).toBe(Colors.primarySoft30)
      expect(cardStyle.borderWidth).toBe(1)
      expect(cardStyle.overflow).not.toBe('hidden')
      // Shadows.popover: offset 0/10, opacity 0.22, layer radius 24 (box blur 48).
      expect(cardStyle.boxShadow).toEqual([
        { offsetX: 0, offsetY: 10, blurRadius: 48, spreadDistance: 0, color: 'rgba(25, 36, 53, 0.22)' },
      ])

      const innerStyle = flattenStyle(
        view.getByTestId('glass-action-sheet-popover-inner').props.style
      )
      expect(innerStyle.overflow).toBe('hidden')

      const scrimStyle = flattenStyle(view.getByTestId('glass-action-sheet-scrim').props.style)
      expect(scrimStyle.backgroundColor).toBe(Colors.scrimDark20)

      await view.unmount()
    })

    it('renders destructive option text and icon in Colors.error with transparent rest background', async () => {
      const view = await render(
        <GlassActionSheet
          visible
          onClose={jest.fn()}
          anchor={{ x: 24, y: 120, width: 200, height: 50, align: 'end' }}
          options={[
            { text: 'نسخ النص', icon: 'copy-outline', onPress: jest.fn(), style: 'default' },
            { text: 'حذف الرسالة', icon: 'trash-outline', onPress: jest.fn(), style: 'destructive' },
          ]}
        />
      )

      const destructiveBtn = view.getByTestId('glass-action-sheet-option-1')
      const resolvedStyle =
        typeof destructiveBtn.props.style === 'function'
          ? flattenStyle(destructiveBtn.props.style({ pressed: false }))
          : flattenStyle(destructiveBtn.props.style)
      expect(resolvedStyle.backgroundColor).toBe('transparent')

      const destructiveText = view.getByText('حذف الرسالة')
      expect(flattenStyle(destructiveText.props.style).color).toBe(Colors.error)

      // Both icon and text inside destructive row render with Colors.error
      const errorColoredNodes = findNodes(
        view.toJSON(),
        (n) => flattenStyle(n.props?.style).color === Colors.error || n.props?.color === Colors.error
      )
      expect(errorColoredNodes.length).toBeGreaterThanOrEqual(2)

      await view.unmount()
    })

    it('closes menu before invoking option.onPress and fires option.onPress once', async () => {
      const events: string[] = []
      const onAction = jest.fn(() => {
        events.push(`action:sheetOpen=${Boolean(useToastStore.getState().activeSheet)}`)
      })

      const view = await render(<GlassActionSheetHost />)
      await act(async () => {
        toastService.showActionSheet({
          anchor: { x: 20, y: 120, width: 160, height: 48 },
          options: [{ text: 'تثبيت', icon: 'pin-outline', onPress: onAction }],
        })
      })

      await act(async () => {
        fireEvent.press(view.getByTestId('glass-action-sheet-option-0'))
      })

      expect(onAction).toHaveBeenCalledTimes(1)
      expect(events).toEqual(['action:sheetOpen=false'])
      expect(useToastStore.getState().activeSheet).toBeNull()

      await view.unmount()
    })

    it('dismisses popover and invokes onCancel when scrim is pressed', async () => {
      const onCancel = jest.fn()
      const view = await render(<GlassActionSheetHost />)

      await act(async () => {
        toastService.showActionSheet({
          anchor: { x: 20, y: 120, width: 160, height: 48 },
          options: [{ text: 'تثبيت', icon: 'pin-outline', onPress: jest.fn() }],
          onCancel,
        })
      })

      await act(async () => {
        fireEvent.press(view.getByTestId('glass-action-sheet-scrim'))
      })

      expect(onCancel).toHaveBeenCalledTimes(1)
      expect(useToastStore.getState().activeSheet).toBeNull()

      await view.unmount()
    })
  })

  describe('GlassActionSheetHost — Bottom Sheet mode (anchor absent)', () => {
    it('renders title and cancel button on the colour of the page with scrimDark35', async () => {
      const onCancel = jest.fn()
      const view = await render(<GlassActionSheetHost />)

      await act(async () => {
        toastService.showActionSheet({
          title: 'تغيير الحالة',
          options: [
            { text: 'نشط', onPress: jest.fn(), style: 'default' },
            { text: 'أرشفة', onPress: jest.fn(), style: 'destructive' },
          ],
          onCancel,
        })
      })

      expect(view.getByText('تغيير الحالة')).toBeTruthy()
      expect(view.getByTestId('glass-action-sheet-cancel-btn')).toBeTruthy()

      const cardStyle = flattenStyle(view.getByTestId('glass-action-sheet').props.style)
      expect(cardStyle.backgroundColor).toBe(Colors.page)
      expect(cardStyle.borderColor).toBe(Colors.primarySoft30)

      const scrimStyle = flattenStyle(view.getByTestId('glass-action-sheet-scrim').props.style)
      expect(scrimStyle.backgroundColor).toBe(Colors.scrimDark35)

      await act(async () => {
        fireEvent.press(view.getByTestId('glass-action-sheet-cancel-btn'))
      })

      expect(onCancel).toHaveBeenCalledTimes(1)
      expect(useToastStore.getState().activeSheet).toBeNull()

      await view.unmount()
    })
  })

  describe('computePopoverPlacement', () => {
    const insets = { top: 44, bottom: 34, left: 0, right: 0 }

    it('places popover below anchor when space below is sufficient', () => {
      const res = computePopoverPlacement({
        anchor: { x: 20, y: 120, width: 200, height: 50, align: 'start' },
        optionCount: 3,
        windowWidth: 390,
        windowHeight: 844,
        insets,
        isRTL: false,
      })
      expect(res.placement).toBe('below')
      expect(res.top).toBe(176) // 120 + 50 + 6
      expect(res.left).toBe(20)
      expect(res.width).toBe(248)
    })

    it('flips popover above anchor when near the bottom safe area', () => {
      const res = computePopoverPlacement({
        anchor: { x: 20, y: 710, width: 200, height: 50, align: 'start' },
        optionCount: 3,
        windowWidth: 390,
        windowHeight: 844,
        insets,
        isRTL: false,
      })
      expect(res.placement).toBe('above')
      expect(res.top).toBeLessThan(710)
      expect(res.top).toBeGreaterThanOrEqual(insets.top + 12)
    })

    it('mirrors start/end horizontal alignment in RTL vs LTR', () => {
      const rtlStart = computePopoverPlacement({
        anchor: { x: 100, y: 200, width: 150, height: 48, align: 'start' },
        optionCount: 2,
        windowWidth: 390,
        windowHeight: 844,
        insets,
        isRTL: true,
      })
      // In RTL, 'start' aligns popover right edge to anchor right edge (100 + 150 = 250) -> left = 250 - 248 = 2 -> clamped to 12
      expect(rtlStart.left).toBe(12)

      const rtlEnd = computePopoverPlacement({
        anchor: { x: 100, y: 200, width: 150, height: 48, align: 'end' },
        optionCount: 2,
        windowWidth: 390,
        windowHeight: 844,
        insets,
        isRTL: true,
      })
      // In RTL, 'end' aligns popover left edge to anchor.x (100)
      expect(rtlEnd.left).toBe(100)
    })

    it('clamps width on tiny screens and falls back to centered when anchor is omitted', () => {
      const tiny = computePopoverPlacement({
        anchor: { x: 10, y: 100, width: 180, height: 44 },
        optionCount: 2,
        windowWidth: 220,
        windowHeight: 480,
        insets: { top: 0, bottom: 0, left: 0, right: 0 },
        isRTL: false,
      })
      expect(tiny.width).toBeLessThanOrEqual(220 - 24)

      const centered = computePopoverPlacement({
        anchor: undefined,
        optionCount: 2,
        windowWidth: 390,
        windowHeight: 844,
        insets,
        isRTL: true,
      })
      expect(centered.placement).toBe('centered')
    })
  })

  describe('Long-press callers pass anchor & verified Ionicons', () => {
    let measureSpy: jest.SpyInstance | undefined

    beforeEach(() => {
      measureSpy = jest
        .spyOn(View.prototype as unknown as { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void }, 'measureInWindow')
        .mockImplementation((cb) => {
          cb(24, 210, 342, 76)
        })
    })

    afterEach(() => {
      measureSpy?.mockRestore()
    })

    it('measureViewAnchor uses measureInWindow rect and falls back to touch coords when node is missing or 0x0', () => {
      const onMeasured = jest.fn()
      measureViewAnchor(
        { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => cb(12, 80, 200, 44) } as never,
        undefined,
        'end',
        onMeasured
      )
      expect(onMeasured).toHaveBeenCalledWith({ x: 12, y: 80, width: 200, height: 44, align: 'end' })

      const onZero = jest.fn()
      measureViewAnchor(
        { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => cb(0, 0, 0, 0) } as never,
        { nativeEvent: { pageX: 55, pageY: 190 } } as never,
        'start',
        onZero
      )
      expect(onZero).toHaveBeenCalledWith({ x: 55, y: 190, width: 1, height: 1, align: 'start' })

      const onNull = jest.fn()
      measureViewAnchor(null, { nativeEvent: { pageX: 70, pageY: 220 } } as never, 'center', onNull)
      expect(onNull).toHaveBeenCalledWith({ x: 70, y: 220, width: 1, height: 1, align: 'center' })
    })

    it('ChatItemCard onLongPress forwards room and a defined anchor', async () => {
      const onLongPress = jest.fn()
      const room: ChatRoom = {
        id: 'room-1',
        entityType: 'car',
        entityId: 'listing-1',
        updatedAt: new Date().toISOString(),
        unreadCount: 1,
        participants: [{ id: 'u2', displayName: 'سالم', username: 'salem' }],
      }

      const view = await render(
        <ChatItemCard
          room={room}
          currentUserId="u1"
          isPinned={false}
          onPress={jest.fn()}
          onLongPress={onLongPress}
          onArchive={jest.fn()}
        />
      )

      await act(async () => {
        fireEvent(view.getByTestId('chat-row-room-1'), 'longPress', {
          nativeEvent: { pageX: 44, pageY: 210 },
        })
      })

      expect(onLongPress).toHaveBeenCalledTimes(1)
      expect(onLongPress.mock.calls[0][0].id).toBe('room-1')
      expect(onLongPress.mock.calls[0][1]).toEqual(
        expect.objectContaining({
          x: expect.any(Number),
          y: expect.any(Number),
          width: expect.any(Number),
          height: expect.any(Number),
        })
      )

      await view.unmount()
    })

    it('MessageBubble onLongPress forwards msgId and anchor with align=end for own and align=start for peer', async () => {
      const onLongPress = jest.fn()
      const baseMsg: LocalMessage = {
        id: 'm-1',
        senderId: 'u1',
        content: 'مرحبا',
        type: 'TEXT',
        createdAt: new Date().toISOString(),
      }

      const ownView = await render(
        <MessageBubble
          msg={baseMsg}
          isOwn
          isActiveReactMsgId={false}
          onLongPress={onLongPress}
        />
      )
      await act(async () => {
        fireEvent(ownView.getByTestId('chat_message_bubble'), 'longPress', {
          nativeEvent: { pageX: 120, pageY: 320 },
        })
      })
      expect(onLongPress).toHaveBeenCalledWith(
        'm-1',
        expect.objectContaining({ align: 'end', x: expect.any(Number), y: expect.any(Number) })
      )
      await ownView.unmount()

      onLongPress.mockClear()
      const peerView = await render(
        <MessageBubble
          msg={{ ...baseMsg, id: 'm-2', senderId: 'u2' }}
          isOwn={false}
          isActiveReactMsgId={false}
          onLongPress={onLongPress}
        />
      )
      await act(async () => {
        fireEvent(peerView.getByTestId('chat_message_bubble'), 'longPress', {
          nativeEvent: { pageX: 60, pageY: 360 },
        })
      })
      expect(onLongPress).toHaveBeenCalledWith(
        'm-2',
        expect.objectContaining({ align: 'start', x: expect.any(Number), y: expect.any(Number) })
      )
      await peerView.unmount()
    })

    it('all Ionicons used across D-400 action menus exist in Ionicons.json glyphMap', () => {
      const glyphMap = require('@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json') as Record<string, number>
      const iconNames = [
        'checkmark-done-outline',
        'pin-outline',
        'archive-outline',
        'arrow-undo-circle-outline',
        'arrow-undo-outline',
        'happy-outline',
        'copy-outline',
        'trash-outline',
        'camera-outline',
        'images-outline',
      ]
      for (const name of iconNames) {
        expect(glyphMap[name]).toBeDefined()
      }
    })
  })
})
