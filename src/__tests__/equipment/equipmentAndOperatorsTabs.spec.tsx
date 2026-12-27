import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router } from 'expo-router'
import { apiClient } from '../../api/client'
import OperatorsBrowseScreen from '../../../app/equipment/operators/browse'
import { FilterGlassTokens } from '../../constants/filterGlassTokens'
import { NavVisibilityProvider } from '../../context/NavVisibilityContext'

jest.mock('expo-router', () => require('../helpers/mockExpoRouter').createExpoRouterMock())
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))
jest.mock('../../api/client', () => ({ apiClient: { get: jest.fn() } }))

let queryClient: QueryClient

async function open(page: React.ReactElement) {
  await render(
    <QueryClientProvider client={queryClient}>
      <NavVisibilityProvider>{page}</NavVisibilityProvider>
    </QueryClientProvider>
  )
}

const selected = { color: FilterGlassTokens.tab.activeTextColor }

/** The bar under the page has the same words, so the tab is the first of the two. */
const tab = (label: string) => screen.getAllByText(label)[0]

describe('the tabs of the operators page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.mocked(apiClient.get).mockResolvedValue({ data: { items: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } } })
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  })

  afterEach(async () => {
    await cleanup()
    queryClient.clear()
  })

  it('«معدات» goes back to the equipment and leaves the operators as they were', async () => {
    await open(<OperatorsBrowseScreen />)
    await fireEvent.press(tab('معدات'))
    expect(router.dismissTo).toHaveBeenCalledWith('/equipment/browse')
    expect(tab('الكل')).toHaveStyle(selected)
  })

  it('a role tab still filters the operators', async () => {
    await open(<OperatorsBrowseScreen />)
    await fireEvent.press(tab('سائقون'))
    expect(tab('سائقون')).toHaveStyle(selected)
    expect(router.dismissTo).not.toHaveBeenCalled()
  })
})
