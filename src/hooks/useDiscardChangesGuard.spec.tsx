import { act, renderHook } from '@testing-library/react-native'
import { BackHandler } from 'react-native'
import { usePreventRemove } from 'expo-router'
import { toastService } from '../store/toastStore'
import { useDiscardChangesGuard } from './useDiscardChangesGuard'

jest.mock('expo-router', () => ({ usePreventRemove: jest.fn() }))
jest.mock('../store/toastStore', () => ({ toastService: { confirm: jest.fn() } }))

const confirmMock = toastService.confirm as jest.Mock
const disablePrevention = jest.fn()
type Attempt = { repeat: () => void }
let onLeave: (attempt: Attempt) => void

type Dialog = { onConfirm: () => void; onCancel: () => void }
const lastDialog = (): Dialog => confirmMock.mock.calls[confirmMock.mock.calls.length - 1][0]

describe('useDiscardChangesGuard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(usePreventRemove as jest.Mock).mockImplementation((_prevent: boolean, callback: (attempt: Attempt) => void) => {
      onLeave = callback
      return disablePrevention
    })
  })

  async function guard(hasUnsavedChanges: boolean) {
    const { result } = await renderHook(() => useDiscardChangesGuard(hasUnsavedChanges))
    const repeat = jest.fn()
    return { result, repeat, leave: () => act(async () => onLeave({ repeat })) }
  }

  it('holds the screen and asks when there are unsaved changes', async () => {
    const { repeat, leave } = await guard(true)

    await leave()

    expect(confirmMock).toHaveBeenCalledTimes(1)
    expect(repeat).not.toHaveBeenCalled()
  })

  it('leaves once the person confirms, without asking a second time', async () => {
    const { repeat, leave } = await guard(true)
    await leave()

    await act(async () => lastDialog().onConfirm())

    expect(disablePrevention).toHaveBeenCalledTimes(1)
    expect(repeat).toHaveBeenCalledTimes(1)
    expect(confirmMock).toHaveBeenCalledTimes(1)
  })

  it('shows one question for repeated back presses, and asks again after "keep editing"', async () => {
    const { leave } = await guard(true)
    await leave()
    await leave()
    expect(confirmMock).toHaveBeenCalledTimes(1)

    await act(async () => lastDialog().onCancel())
    await leave()

    expect(confirmMock).toHaveBeenCalledTimes(2)
  })

  it('lets the screen go after a save', async () => {
    const { result, repeat, leave } = await guard(true)

    await act(async () => result.current.allowLeave())
    await leave()

    expect(repeat).toHaveBeenCalledTimes(1)
    expect(confirmMock).not.toHaveBeenCalled()
  })

  it('adds no Android back handler of its own, which would ask twice', async () => {
    const addListener = jest.spyOn(BackHandler, 'addEventListener')

    await guard(true)

    expect(addListener).not.toHaveBeenCalled()
  })
})
