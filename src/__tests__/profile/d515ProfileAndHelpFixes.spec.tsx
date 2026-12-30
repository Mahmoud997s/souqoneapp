import fs from 'fs'
import path from 'path'
import React from 'react'
import { StyleSheet } from 'react-native'
import { render } from '@testing-library/react-native'
import { SupportHelpButton } from '../../components/ui/SupportHelpButton'
import { Colors } from '../../constants/colors'

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}))

describe('D-515 G4 Help button', () => {
  it('N7: SupportHelpButton defaults to white background with >=44pt touch height and removes dead dark variant', async () => {
    const screen = await render(<SupportHelpButton />)
    const btn = screen.getByRole('button')
    const style = StyleSheet.flatten(btn.props.style)
    expect(style.backgroundColor).toBe(Colors.white)
    expect(style.minHeight).toBeGreaterThanOrEqual(44)

    const helpSrc = fs.readFileSync(path.resolve(__dirname, '../../components/ui/SupportHelpButton.tsx'), 'utf8')
    expect(helpSrc).not.toContain("'dark'")
  })
})
