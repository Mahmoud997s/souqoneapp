import React from 'react'
import { View } from 'react-native'
import { render } from '@testing-library/react-native'
import { SharedGlassGroup } from '../SharedGlass'
import { ShowableGlass } from '../ShowableGlass'
import type { GlassSupport } from '../../navigation/glassSupport'

function Glass(props: Record<string, unknown>) {
  return <View {...props} testID="native-glass" />
}
function Container(props: Record<string, unknown>) {
  return <View {...props} testID="native-container" />
}

const liquid = { kind: 'liquid', GlassView: Glass, GlassContainer: Container } as unknown as GlassSupport
const blur: GlassSupport = { kind: 'blur' }

async function group(support: GlassSupport) {
  return await render(
    <SharedGlassGroup support={support} testID="grid">
      {['a', 'b', 'c'].map((id) => (
        <ShowableGlass key={id} testID={`shape-${id}`} shown radius={14} washColor="white" line={false} />
      ))}
    </SharedGlassGroup>,
  )
}

describe('SharedGlassGroup', () => {
  it('blur: one shared blur behind the group, each shape only a wash', async () => {
    const ui = await group(blur)
    expect(ui.getAllByTestId(/-glass-blur$/)).toHaveLength(1)
    expect(ui.getByTestId('grid-shared-glass-blur')).toBeTruthy()
    for (const id of ['a', 'b', 'c']) expect(ui.getByTestId(`shape-${id}-wash`)).toBeTruthy()
  })

  it('liquid: the shapes sit in one native glass container', async () => {
    const ui = await group(liquid)
    expect(ui.getAllByTestId('native-container')).toHaveLength(1)
    expect(ui.getAllByTestId('native-glass')).toHaveLength(3)
    expect(ui.queryByTestId('grid-shared-glass-blur')).toBeNull()
  })
})
