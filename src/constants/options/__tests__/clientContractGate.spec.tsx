import React from 'react'
import { render, fireEvent } from '@testing-library/react-native'
import { Linking } from 'react-native'
import { apiClient } from '../../../api/client'
import { useClientContractStore } from '../../../store/clientContractStore'
import { ForceUpdateScreen } from '../../../components/ui/ForceUpdateScreen'
import {
  CLIENT_CONTRACT_HEADER,
  CLIENT_CONTRACT_UPGRADE_MESSAGE,
  CLIENT_CONTRACT_VERSION,
} from '../clientContract'

describe('Client contract version gate (TASK 2)', () => {
  beforeEach(() => {
    jest.restoreAllMocks()
    useClientContractStore.getState().resetForTests()
  })

  it('sends X-Client-Contract = 2 in apiClient default headers', () => {
    expect(CLIENT_CONTRACT_VERSION).toBe(2)
    expect(apiClient.defaults.headers[CLIENT_CONTRACT_HEADER]).toBe('2')
  })

  it('version equal (/app/config returns 2) keeps normal app unblocked', async () => {
    jest.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: { minClientContract: 2 },
    } as never)

    const ok = await useClientContractStore.getState().checkAppConfig()
    expect(ok).toBe(true)
    expect(useClientContractStore.getState().upgradeRequired).toBe(false)
  })

  it('version below (/app/config returns 3) triggers blocking update screen', async () => {
    jest.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: { minClientContract: 3 },
    } as never)

    const ok = await useClientContractStore.getState().checkAppConfig()
    expect(ok).toBe(false)
    expect(useClientContractStore.getState().upgradeRequired).toBe(true)

    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValueOnce(true as never)
    const { getByTestId } = await render(
      <ForceUpdateScreen message={useClientContractStore.getState().message} />,
    )
    expect(getByTestId('force-update-screen')).toBeTruthy()
    expect(getByTestId('force-update-message').props.children).toBe(
      CLIENT_CONTRACT_UPGRADE_MESSAGE,
    )
    fireEvent.press(getByTestId('force-update-button'))
    expect(openSpy).toHaveBeenCalledTimes(1)
  })

  it('426 response triggers blocking update screen without crashing', async () => {
    const responseHandlers = (apiClient.interceptors.response as unknown as {
      handlers: Array<{ rejected?: (err: unknown) => Promise<unknown> }>
    }).handlers
    const rejectedHandler = responseHandlers.find((h) => typeof h?.rejected === 'function')?.rejected
    expect(rejectedHandler).toBeDefined()

    const error426 = {
      config: { url: '/listings' },
      response: {
        status: 426,
        data: {
          statusCode: 426,
          code: 'CLIENT_UPGRADE_REQUIRED',
          message: CLIENT_CONTRACT_UPGRADE_MESSAGE,
          minClientContract: 3,
        },
      },
    }

    await expect(rejectedHandler!(error426)).rejects.toBe(error426)
    expect(useClientContractStore.getState().upgradeRequired).toBe(true)
    expect(useClientContractStore.getState().minClientContract).toBe(3)
  })

  it('/app/config unreachable does NOT block app and retries cleanly on next check', async () => {
    const getSpy = jest
      .spyOn(apiClient, 'get')
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce({ data: { minClientContract: 2 } } as never)

    const first = await useClientContractStore.getState().checkAppConfig()
    expect(first).toBe(true)
    expect(useClientContractStore.getState().upgradeRequired).toBe(false)

    const second = await useClientContractStore.getState().checkAppConfig()
    expect(second).toBe(true)
    expect(useClientContractStore.getState().upgradeRequired).toBe(false)
    expect(getSpy).toHaveBeenCalledTimes(2)
  })
})
