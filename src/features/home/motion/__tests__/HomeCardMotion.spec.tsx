import React from 'react'
import { Text } from 'react-native'
import { render } from '@testing-library/react-native'
import { HomeCardMotion, HomeMotionProvider, type HomeMotionValue } from '../HomeCardMotion'
import { createEnterTracker } from '../homeEnterTracker'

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
})
