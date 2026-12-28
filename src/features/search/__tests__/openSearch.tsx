import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NavVisibilityProvider } from '../../../context/NavVisibilityContext'
import { SearchPage } from '../SearchPage'

let client: QueryClient

const page = () => (
  <QueryClientProvider client={client}>
    <NavVisibilityProvider>
      <SearchPage />
    </NavVisibilityProvider>
  </QueryClientProvider>
)

export async function openSearch() {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity, networkMode: 'always' } } })
  await render(page())
}

export const drawAgain = () => screen.rerender(page())
export const closeClient = () => client.clear()
