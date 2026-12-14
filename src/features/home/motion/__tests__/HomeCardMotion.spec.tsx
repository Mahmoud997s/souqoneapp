import React from 'react'
import { Pressable, Text } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { HomeCardMotion, HomeMotionProvider, PRESS_FEEDBACK_DELAY_MS, type HomeMotionValue } from '../HomeCardMotion'
import { createEnterTracker } from '../homeEnterTracker'
import { useCardPressFeedback } from '../../../../components/ui/cardPressFeedback'

/** Stands for a card: its own button passes the press on, as the real cards do. */
function CardButton({ onSeen }: { onSeen?: (feedback: ReturnType<typeof useCardPressFeedback>) => void }) {
  const feedback = useCardPressFeedback()
  onSeen?.(feedback)
  return (
    <Pressable testID="card-button" onPress={() => {}} {...feedback}>
      <Text>card</Text>
    </Pressable>
  )
}

describe('HomeCardMotion (plan 6.6)', () => {
  it('draws the card and claims its entering once per round', async () => {
    const tracker = createEnterTracker(() => 0)
    const value: HomeMotionValue = { tracker, round: 0, reduceMotion: false }
    const screen = await render(
      <HomeMotionProvider value={value}>
        <HomeCardMotion motionKey="LISTING:1"><Text>card</Text></HomeCardMotion>
      </HomeMotionProvider>,
    )
    expect(screen.getByText('card')).toBeTruthy()
    expect(screen.getByTestId('home-card-motion-LISTING:1')).toBeTruthy()
    expect(tracker.has('LISTING:1')).toBe(true)
  })

  it('works without the home list around it', async () => {
    const screen = await render(<HomeCardMotion motionKey="x"><Text>card</Text></HomeCardMotion>)
    expect(screen.getByText('card')).toBeTruthy()
  })

  it('answers the finger through the card\'s own button, with no gesture per card', async () => {
    const source = require('fs').readFileSync(require.resolve('../HomeCardMotion'), 'utf8') as string
    expect(source).not.toMatch(/react-native-gesture-handler/)

    const tracker = createEnterTracker(() => 0)
    let seen: ReturnType<typeof useCardPressFeedback> = {}
    const screen = await render(
      <HomeMotionProvider value={{ tracker, round: 0, reduceMotion: false }}>
        <HomeCardMotion motionKey="LISTING:1">
          <CardButton onSeen={(f) => (seen = f)} />
        </HomeCardMotion>
      </HomeMotionProvider>,
    )
    expect(typeof seen.onPressIn).toBe('function')
    expect(typeof seen.onPressOut).toBe('function')
    await fireEvent(screen.getByTestId('card-button'), 'pressIn')
    await fireEvent(screen.getByTestId('card-button'), 'pressOut')
  })

  it('does not shrink with reduced motion, and a card outside the home gets no handlers', async () => {
    const tracker = createEnterTracker(() => 0)
    let reduced: ReturnType<typeof useCardPressFeedback> = { onPressIn: () => {} }
    await render(
      <HomeMotionProvider value={{ tracker, round: 0, reduceMotion: true }}>
        <HomeCardMotion motionKey="LISTING:1">
          <CardButton onSeen={(f) => (reduced = f)} />
        </HomeCardMotion>
      </HomeMotionProvider>,
    )
    expect(reduced.onPressIn).toBeUndefined()

    let outside: ReturnType<typeof useCardPressFeedback> = { onPressIn: () => {} }
    await render(<CardButton onSeen={(f) => (outside = f)} />)
    expect(outside).toEqual({})
  })

  it('a recycled view enters again for its new card only', async () => {
    const tracker = createEnterTracker(() => 0)
    const value: HomeMotionValue = { tracker, round: 0, reduceMotion: false }
    const screen = await render(
      <HomeMotionProvider value={value}>
        <HomeCardMotion motionKey="LISTING:1"><Text>card</Text></HomeCardMotion>
      </HomeMotionProvider>,
    )
    await screen.rerender(
      <HomeMotionProvider value={value}>
        <HomeCardMotion motionKey="LISTING:2"><Text>card</Text></HomeCardMotion>
      </HomeMotionProvider>,
    )
    expect(tracker.has('LISTING:1')).toBe(true)
    expect(tracker.has('LISTING:2')).toBe(true)
    expect(screen.getByTestId('home-card-motion-LISTING:2')).toBeTruthy()
  })

  it('a touch on a part that is not a button still shrinks the card, and a button answers first', async () => {
    const tracker = createEnterTracker(() => 0)
    const screen = await render(
      <HomeMotionProvider value={{ tracker, round: 0, reduceMotion: false }}>
        <HomeCardMotion motionKey="LISTING:1"><Text>badge</Text></HomeCardMotion>
      </HomeMotionProvider>,
    )
    const card = screen.getByTestId('home-card-motion-LISTING:1')
    // Bubbling: buttons inside are asked first; the card only takes what is left.
    expect(card.props.onStartShouldSetResponder()).toBe(true)
    expect(card.props.onResponderTerminationRequest()).toBe(true)
    expect(typeof card.props.onResponderGrant).toBe('function')
    expect(card.props.onResponderRelease).toBe(card.props.onResponderTerminate)

    const reduced = await render(
      <HomeMotionProvider value={{ tracker, round: 0, reduceMotion: true }}>
        <HomeCardMotion motionKey="LISTING:2"><Text>badge</Text></HomeCardMotion>
      </HomeMotionProvider>,
    )
    expect(reduced.getByTestId('home-card-motion-LISTING:2').props.onStartShouldSetResponder()).toBe(false)
  })

  it('a touch that starts a scroll never shrinks the card: the press waits for a still finger', async () => {
    const value: HomeMotionValue = { tracker: createEnterTracker(() => 0), round: 0, reduceMotion: false }
    let seen: ReturnType<typeof useCardPressFeedback> = {}
    const screen = await render(
      <HomeMotionProvider value={value}>
        <HomeCardMotion motionKey="LISTING:9">
          <CardButton onSeen={(f) => (seen = f)} />
        </HomeCardMotion>
      </HomeMotionProvider>,
    )
    // Buttons (Pressable and TouchableOpacity) start their press only after the wait,
    // so the list takes a scrolling touch before any press, or press animation, starts.
    expect(seen.unstable_pressDelay).toBe(PRESS_FEEDBACK_DELAY_MS)
    expect(seen.delayPressIn).toBe(PRESS_FEEDBACK_DELAY_MS)
    expect(PRESS_FEEDBACK_DELAY_MS).toBeGreaterThanOrEqual(100)
    // A touch the card takes itself and loses to the scroll at once ends with no spring.
    const card = screen.getByTestId('home-card-motion-LISTING:9')
    const now = jest.spyOn(Date, 'now')
    now.mockReturnValue(1000)
    card.props.onResponderGrant()
    now.mockReturnValue(1000 + PRESS_FEEDBACK_DELAY_MS - 1)
    expect(() => card.props.onResponderTerminate()).not.toThrow()
    now.mockRestore()
  })
})
