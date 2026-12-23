import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { CardAvatar } from '../CardAvatar'

const avatar = (name: string, uri: string | null) => <CardAvatar name={name} uri={uri} size={36} testIDPrefix="seller" />
const failPhoto = () => act(async () => fireEvent(screen.getByTestId('seller-photo'), 'error', { nativeEvent: { error: 'not found' } }))

describe('CardAvatar', () => {
  it('shows the first letter when there is no photo', async () => {
    await render(avatar('سالم', null))

    expect(screen.getByText('س')).toBeTruthy()
  })

  it('shows the first letter when the photo fails', async () => {
    await render(avatar('سالم', 'https://cdn.test/broken.jpg'))

    await failPhoto()

    expect(screen.getByText('س')).toBeTruthy()
    expect(screen.queryByTestId('seller-photo')).toBeNull()
  })

  it("shows the next seller's photo when the list reuses an avatar whose photo failed", async () => {
    const { rerender } = await render(avatar('سالم', 'https://cdn.test/broken.jpg'))
    await failPhoto()

    await rerender(avatar('ناصر', 'https://cdn.test/nasser.jpg'))

    expect(screen.getByTestId('seller-photo').props.source).toEqual([{ uri: 'https://cdn.test/nasser.jpg' }])
  })
})
