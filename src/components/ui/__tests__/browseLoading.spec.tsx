import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { BrowseEmptyState } from '../BrowseEmptyState'

describe('BrowseEmptyState while the list loads', () => {
  it('fills the screen with large card shapes that breathe together', async () => {
    await render(<BrowseEmptyState isLoading isError={false} onRetry={() => undefined} />)
    expect(screen.getAllByTestId('card-skeleton')).toHaveLength(3)
    expect(screen.getAllByTestId('skeleton-pulse')).toHaveLength(1)
  })
})
