import React from 'react'
import { Text } from 'react-native'
import { render } from '@testing-library/react-native'
import { SmartHomeCardDesignProvider } from '../components/SmartHomeCardDesignProvider'
import { useCardDesign } from '../../../context/CardDesignContext'

const mockConfig = { enabled: false, isSettled: false }
jest.mock('../hooks/useHomeFeedConfig', () => ({ useHomeFeedConfig: () => mockConfig }))

function Probe() {
  return <Text testID="design">{useCardDesign()}</Text>
}

describe('SmartHomeCardDesignProvider', () => {
  it.each([
    [false, false, 'legacy'],
    [false, true, 'legacy'],
    [true, true, 'v2'],
  ])('enabled=%s settled=%s gives the %s card look', async (enabled, isSettled, design) => {
    Object.assign(mockConfig, { enabled, isSettled })
    const r = await render(
      <SmartHomeCardDesignProvider>
        <Probe />
      </SmartHomeCardDesignProvider>,
    )
    expect(r.getByTestId('design').props.children).toBe(design)
  })

  it('is the legacy look with no provider at all', async () => {
    const r = await render(<Probe />)
    expect(r.getByTestId('design').props.children).toBe('legacy')
  })
})
