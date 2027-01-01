import { fireEvent, render, screen } from '@testing-library/react-native'
import { PhotoStrip } from './PhotoStrip'

const photos = [{ uri: 'file:///a.jpg' }, { uri: 'file:///b.jpg' }]
const heroButtons = () => screen.getAllByTestId(/^(star|remove)-photo$/).map((button) => button.props.testID)

describe('PhotoStrip', () => {
  it('keeps delete in its corner when the star leaves, so a second tap cannot reach it', async () => {
    const onChange = jest.fn()
    const { rerender } = await render(<PhotoStrip photos={photos} max={5} onChange={onChange} onAdd={jest.fn()} />)
    await fireEvent.press(screen.getByTestId('thumb-1'))
    // The group is anchored at its end, so what is drawn last holds the corner.
    expect(heroButtons()).toEqual(['star-photo', 'remove-photo'])

    await fireEvent.press(screen.getByTestId('star-photo'))
    await rerender(<PhotoStrip photos={onChange.mock.calls[0][0]} max={5} onChange={onChange} onAdd={jest.fn()} />)

    expect(onChange).toHaveBeenCalledWith([photos[1], photos[0]])
    expect(heroButtons()).toEqual(['remove-photo'])
  })
})
