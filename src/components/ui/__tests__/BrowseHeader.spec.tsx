import React from 'react'
import { fireEvent, render } from '@testing-library/react-native'
import { router } from 'expo-router'
import { BrowseHeader } from '../BrowseHeader'

jest.mock('expo-router', () => require('../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock())

async function pressBack() {
  const ui = await render(
    <BrowseHeader searchQuery="" onSearchChange={jest.fn()} activeFiltersCount={0} onFilterPress={jest.fn()} />
  )
  await fireEvent.press(ui.getByLabelText('رجوع'))
}

describe('the back button on the browse pages', () => {
  beforeEach(() => jest.clearAllMocks())

  it('goes back to the page before', async () => {
    jest.mocked(router.canGoBack).mockReturnValue(true)
    await pressBack()
    expect(router.back).toHaveBeenCalledTimes(1)
    expect(router.replace).not.toHaveBeenCalled()
  })

  it('goes to the home when there is no page before, as after publishing or from a link', async () => {
    jest.mocked(router.canGoBack).mockReturnValue(false)
    await pressBack()
    expect(router.replace).toHaveBeenCalledWith('/(tabs)')
    expect(router.back).not.toHaveBeenCalled()
  })
})
