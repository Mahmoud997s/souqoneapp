import { renderHook } from '@testing-library/react-native'
import * as reanimated from 'react-native-reanimated'
import { useAppReducedMotion } from './useAppReducedMotion'

describe('useAppReducedMotion', () => {
  it.each([
    [undefined, false],
    [false, false],
    [true, true],
  ])('reads the system setting %s as %s', async (setting, expected) => {
    const spy = jest.spyOn(reanimated, 'useReducedMotion').mockReturnValue(setting as boolean)
    const { result } = await renderHook(() => useAppReducedMotion())
    expect(result.current).toBe(expected)
    spy.mockRestore()
  })
})
