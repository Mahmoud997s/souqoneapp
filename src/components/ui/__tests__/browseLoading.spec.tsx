import React from 'react'
import { Text } from 'react-native'
import { render, screen } from '@testing-library/react-native'
import { BrowseEmptyState } from '../BrowseEmptyState'

const loading = { isLoading: true, isError: false, onRetry: () => undefined }

describe('BrowseEmptyState while the list loads', () => {
  it('fills the screen with large card shapes that breathe together', async () => {
    await render(<BrowseEmptyState {...loading} />)
    expect(screen.getAllByTestId('card-skeleton')).toHaveLength(3)
    expect(screen.getAllByTestId('skeleton-pulse')).toHaveLength(1)
  })

  it("draws a section's own shapes when it has them", async () => {
    await render(<BrowseEmptyState {...loading} renderSkeleton={() => <Text>own</Text>} />)
    expect(screen.getByText('own')).toBeTruthy()
    expect(screen.queryByTestId('card-skeleton')).toBeNull()
  })
})
