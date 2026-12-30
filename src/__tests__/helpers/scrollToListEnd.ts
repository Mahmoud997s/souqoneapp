import { act, fireEvent, screen } from '@testing-library/react-native'

/**
 * The reader reaches the foot of one of React Native's own lists. A phone tells a list where it is scrolled
 * to and how long it is; the list then works out in a later batch which rows that covers, and only then
 * can it see its end.
 */
export async function scrollToListEnd(testID: string) {
  const list = screen.getByTestId(testID)
  await fireEvent.scroll(list, {
    nativeEvent: {
      contentOffset: { x: 0, y: 300 },
      contentSize: { width: 390, height: 1000 },
      layoutMeasurement: { width: 390, height: 700 },
    },
  })
  await fireEvent(list, 'contentSizeChange', 390, 999)
  await act(() => new Promise<void>((done) => setTimeout(done, 200)))
  await fireEvent(list, 'contentSizeChange', 390, 1000)
}
