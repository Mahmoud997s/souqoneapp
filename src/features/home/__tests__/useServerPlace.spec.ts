import { renderHook } from '@testing-library/react-native'
import type { HomeFeedLocation } from '../api/homeFeedTypes'
import { useServerPlace } from '../hooks/useServerPlace'

const SEEB: HomeFeedLocation = {
  source: 'gps',
  governorateId: 1,
  governorateName: 'مسقط',
  wilayaId: 7,
  wilayaName: 'السيب',
}

describe('the place the server ranked for', () => {
  it('is told when it comes and when it changes, not when a page repeats it', async () => {
    const onChange = jest.fn()
    const { rerender } = await renderHook(
      ({ location }: { location: HomeFeedLocation | null }) => useServerPlace(location, onChange),
      { initialProps: { location: null } },
    )
    expect(onChange).not.toHaveBeenCalled()
    await rerender({ location: SEEB })
    await rerender({ location: { ...SEEB } })
    expect(onChange.mock.calls).toEqual([[SEEB]])

    const bawshar = { ...SEEB, wilayaId: 8, wilayaName: 'بوشر' }
    await rerender({ location: bawshar })
    expect(onChange).toHaveBeenLastCalledWith(bawshar)
  })
})
