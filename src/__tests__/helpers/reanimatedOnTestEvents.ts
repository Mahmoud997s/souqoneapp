import { useRef, useState } from 'react'
import type { NativeScrollEvent } from 'react-native'

type Scrolled = NativeScrollEvent & { phase?: keyof typeof PHASES }

const PHASES = {
  beginDrag: 'onBeginDrag',
  endDrag: 'onEndDrag',
  momentumBegin: 'onMomentumBegin',
  momentumEnd: 'onMomentumEnd',
} as const

type ScrollHandler = (event: NativeScrollEvent) => void
type ScrollHandlers = Partial<Record<(typeof PHASES)[keyof typeof PHASES] | 'onScroll', ScrollHandler>>

/**
 * Reanimated with its values and reactions on the test's own thread. The scroll handler runs
 * straight on the test's scroll events; their `phase` picks the drag and momentum callbacks.
 */
export function reanimatedOnTestEvents() {
  const base = jest.requireActual('react-native-reanimated/mock')
  return {
    ...base,
    // The library's mock makes a new value on every render; the phone keeps one, and reads a derived one live.
    useSharedValue: (initial: unknown) => useState(() => base.useSharedValue(initial))[0],
    useDerivedValue: (read: () => unknown) => ({
      get value() {
        return read()
      },
    }),
    // A style follows its values with nothing drawn again: each part of it is read when the test looks.
    useAnimatedStyle: (read: () => object) =>
      Object.defineProperties(
        {},
        Object.fromEntries(
          Object.keys(read()).map((part) => [part, { enumerable: true, get: () => Reflect.get(read(), part) }]),
        ),
      ),
    // On the phone a reaction runs when a value it reads changes; here, when the page is drawn with it changed.
    useAnimatedReaction: (read: () => unknown, react: (now: unknown, before: unknown) => void) => {
      const last = useRef<unknown>(null)
      const now = read()
      const before = last.current
      if (now === before) return
      last.current = now
      react(now, before)
    },
    useReducedMotion: jest.fn(() => false),
    useAnimatedScrollHandler:
      (given: ScrollHandlers | ScrollHandler) =>
      ({ nativeEvent }: { nativeEvent: Scrolled }) => {
        const handlers = typeof given === 'function' ? { onScroll: given } : given
        handlers[nativeEvent.phase ? PHASES[nativeEvent.phase] : 'onScroll']?.(nativeEvent)
      },
  }
}
