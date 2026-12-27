import React, { Profiler } from 'react'
import { render, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NavVisibilityProvider } from '../../../context/NavVisibilityContext'
import { BrowsePage } from '../components/BrowsePage'
import type { BrowseSection } from '../model/section'
import { CARS } from '../sections/cars/carsSection'

export const onDraw = jest.fn()
let client: QueryClient

const page = (section: BrowseSection) => (
  <QueryClientProvider client={client}>
    <NavVisibilityProvider>
      <Profiler id="browse" onRender={onDraw}>
        <BrowsePage section={section} />
      </Profiler>
    </NavVisibilityProvider>
  </QueryClientProvider>
)

/** The page as it opens, before any answer. The cars' own when no section is named. */
export async function openPage(section: BrowseSection = CARS) {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity, networkMode: 'always' } } })
  await render(page(section))
}

/** The first car on the page, once it is there. A card tells a screen reader its whole line, and hides its parts. */
export const firstAd = () => screen.findByText('سيارة 1', { includeHiddenElements: true })

/** The page once its ads are there. */
export async function openPageWithAds() {
  await openPage()
  await firstAd()
}

export const drawAgain = () => screen.rerender(page(CARS))
export const closeClient = () => client.clear()
