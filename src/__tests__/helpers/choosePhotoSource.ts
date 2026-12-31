import { act, fireEvent, screen } from '@testing-library/react-native'

/** Takes a source from the open sheet, then lets iOS see the sheet gone, which is when the choice is acted on. */
export async function choosePhotoSource(source: 'library' | 'camera') {
  const { onDismiss } = screen.getByTestId('photo-source-window').props
  await act(async () => {
    fireEvent.press(screen.getByTestId(`option-${source}`))
  })
  await act(async () => onDismiss())
}
