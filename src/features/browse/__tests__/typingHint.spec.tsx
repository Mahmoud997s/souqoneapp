import React from 'react'
import { useReducedMotion, type SharedValue } from 'react-native-reanimated'
import { act, render, screen } from '@testing-library/react-native'
import { TypingHint } from '../components/header/TypingHint'

jest.mock('react-native-reanimated', () =>
  jest.requireActual('../../../__tests__/helpers/reanimatedOnTestEvents').reanimatedOnTestEvents(),
)

const LINE = 'تدوّر على كامري؟'
const LINES = [LINE, 'سيارة باليوم'] as const
const shown = { value: true } as SharedValue<boolean>

const hint = (isPageOpen = true) => <TypingHint sentences={LINES} onScreen={{ areShown: shown, isPageOpen }} />
const written = () => screen.getByTestId('browse-typing', { includeHiddenElements: true }).props.children
/** Each letter waits for the one before it to be drawn. */
async function pass(ms: number) {
  for (let left = ms; left > 0; left -= 30) await act(async () => jest.advanceTimersByTimeAsync(30))
}

beforeEach(() => jest.useFakeTimers())
afterEach(() => {
  jest.useRealTimers()
  jest.mocked(useReducedMotion).mockReturnValue(false)
})

it('writes the first line a letter at a time, and the next one after it', async () => {
  await render(hint())
  await pass(500)
  expect(LINE.startsWith(written())).toBe(true)
  expect(written()).not.toBe('')
  expect(written()).not.toBe(LINE)
  await pass(1200)
  expect(written()).toBe(LINE)
  await pass(3000)
  expect(LINES[1].startsWith(written())).toBe(true)
})

it('rests while another page is in front, and goes on from where it was', async () => {
  await render(hint())
  await pass(600)
  await screen.rerender(hint(false))
  const stoppedAt = written()
  await pass(10_000)
  expect(written()).toBe(stoppedAt)
  await screen.rerender(hint())
  await pass(300)
  expect(written().length).toBeGreaterThan(stoppedAt.length)
  expect(LINE.startsWith(written())).toBe(true)
})

it('with reduced motion the first line simply stands there', async () => {
  jest.mocked(useReducedMotion).mockReturnValue(true)
  await render(hint())
  expect(written()).toBe(LINE)
  await pass(10_000)
  expect(written()).toBe(LINE)
})
