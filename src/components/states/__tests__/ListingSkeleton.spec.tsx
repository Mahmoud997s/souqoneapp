import React from 'react'
import { StyleSheet } from 'react-native'
import { render, screen, fireEvent, cleanup } from '@testing-library/react-native'
import { ListingSkeleton } from '../ListingSkeleton'

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

describe('ListingSkeleton', () => {
  const onBack = jest.fn()

  afterEach(() => {
    cleanup()
    jest.clearAllMocks()
  })

  it('renders all skeleton placeholder sections correctly', async () => {
    await render(<ListingSkeleton onBack={onBack} />)

    expect(screen.getByTestId('detail-skeleton')).toBeTruthy()
    expect(screen.getByTestId('detail-skeleton-top-bar')).toBeTruthy()
    expect(screen.getByTestId('skeleton-gallery-block')).toBeTruthy()
    expect(screen.getByTestId('skeleton-title-line')).toBeTruthy()
    expect(screen.getByTestId('skeleton-price-block')).toBeTruthy()
    expect(screen.getByTestId('skeleton-seller-card')).toBeTruthy()
    expect(screen.getByTestId('skeleton-bottom-bar')).toBeTruthy()
  })

  it('triggers onBack when top bar back button is pressed', async () => {
    await render(<ListingSkeleton onBack={onBack} />)

    const backButton = screen.getByTestId('nav-back-button')
    await fireEvent.press(backButton)
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('does not render top bar when onBack is not provided', async () => {
    await render(<ListingSkeleton />)

    expect(screen.queryByTestId('detail-skeleton-top-bar')).toBeNull()
    expect(screen.getByTestId('skeleton-gallery-block')).toBeTruthy()
  })

  it('breathes its shapes while it waits, under the brand bar', async () => {
    await render(<ListingSkeleton onBack={onBack} />)

    expect(screen.getByTestId('skeleton-pulse')).toBeTruthy()
    const bar = StyleSheet.flatten(screen.getByTestId('detail-skeleton-top-bar').props.style)
    expect(bar).toEqual(expect.objectContaining({ position: 'absolute', zIndex: 50 }))
  })
})
