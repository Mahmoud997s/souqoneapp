import React, { Profiler } from 'react'
import { render, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NavVisibilityProvider } from '../../../context/NavVisibilityContext'
import { BrowsePage } from '../components/BrowsePage'
import { CARS } from '../sections/cars/carsSection'

export const onDraw = jest.fn()
let client: QueryClient

const page = () => (
  <QueryClientProvider client={client}>
    <NavVisibilityProvider>
      <Profiler id="browse" onRender={onDraw}>
        <BrowsePage section={CARS} />
      </Profiler>
    </NavVisibilityProvider>
  </QueryClientProvider>
)

/** The cars page as it opens, before any answer. */
export async function openPage() {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity, networkMode: 'always' } } })
  await render(page())
}

/** The first ad on the page, once it is there. A card tells a screen reader its whole line, and hides its parts. */
export const firstAd = () => screen.findByText('سيارة 1', { includeHiddenElements: true })

/** The page once its ads are there. */
export async function openPageWithAds() {
  await openPage()
  await firstAd()
}

export const drawAgain = () => screen.rerender(page())
export const closeClient = () => client.clear()
