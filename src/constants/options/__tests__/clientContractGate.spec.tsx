import React from 'react'
import { render, fireEvent } from '@testing-library/react-native'
import { Linking, Platform } from 'react-native'
import { axiosOk } from '../../../__tests__/helpers/typedFixtures'
import { apiClient } from '../../../api/client'
import { checkClientContractConfig } from '../../../api/appConfig'
import { useClientContractStore } from '../../../store/clientContractStore'
import { ForceUpdateScreen } from '../../../components/ui/ForceUpdateScreen'
import {
  APP_UPDATE_URLS,
  CLIENT_CONTRACT_HEADER,
  CLIENT_CONTRACT_UPGRADE_MESSAGE,
  CLIENT_CONTRACT_VERSION,
} from '../clientContract'

describe('Client contract version gate (TASK 2)', () => {
  beforeEach(() => {
    jest.restoreAllMocks()
    useClientContractStore.getState().resetForTests()
  })

  it('sends X-Client-Contract = 4 in apiClient default headers', () => {
    expect(CLIENT_CONTRACT_VERSION).toBe(4)
    expect(apiClient.defaults.headers[CLIENT_CONTRACT_HEADER]).toBe('4')
  })

  it('uses real TestFlight and Play Store URLs with no placeholders', () => {
    expect(APP_UPDATE_URLS.ios).toBe('https://apps.apple.com/app/id6841647801')
    expect(APP_UPDATE_URLS.android).toBe('market://details?id=com.souqone.app')
    expect(APP_UPDATE_URLS.androidFallback).toBe(
      'https://play.google.com/store/apps/details?id=com.souqone.app',
    )
  })

  it('version equal (/app/config returns 4) keeps normal app unblocked', async () => {
    jest.spyOn(apiClient, 'get').mockResolvedValueOnce(
      axiosOk({ minClientContract: 4 }),
    )

    const ok = await checkClientContractConfig()
    expect(ok).toBe(true)
    expect(useClientContractStore.getState().upgradeRequired).toBe(false)
  })

  it('version below (/app/config returns 5) triggers blocking update screen', async () => {
    jest.spyOn(apiClient, 'get').mockResolvedValueOnce(
      axiosOk({ minClientContract: 5 }),
    )

    const ok = await checkClientContractConfig()
    expect(ok).toBe(false)
    expect(useClientContractStore.getState().upgradeRequired).toBe(true)

    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValueOnce(undefined)
    const { getByTestId } = await render(
      <ForceUpdateScreen message={useClientContractStore.getState().message} />,
    )
    expect(getByTestId('force-update-screen')).toBeTruthy()
    expect(getByTestId('force-update-message').props.children).toBe(
      CLIENT_CONTRACT_UPGRADE_MESSAGE,
    )
    fireEvent.press(getByTestId('force-update-button'))
    const expectedUrl = Platform.OS === 'ios' ? APP_UPDATE_URLS.ios : APP_UPDATE_URLS.android
    expect(openSpy).toHaveBeenCalledWith(expectedUrl)
  })

  it('426 response triggers blocking update screen without crashing', async () => {
    const error426 = {
      config: { url: '/listings' },
      response: {
        status: 426,
        data: {
          statusCode: 426,
          code: 'CLIENT_UPGRADE_REQUIRED',
          message: CLIENT_CONTRACT_UPGRADE_MESSAGE,
          minClientContract: 5,
        },
      },
    }

    await expect(
      apiClient.get('/listings', {
        adapter: () => Promise.reject(error426),
      }),
    ).rejects.toBe(error426)

    expect(useClientContractStore.getState().upgradeRequired).toBe(true)
    expect(useClientContractStore.getState().minClientContract).toBe(5)
  })

  it('/app/config unreachable does NOT block app and retries cleanly on next check', async () => {
    const getSpy = jest
      .spyOn(apiClient, 'get')
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce(axiosOk({ minClientContract: 4 }))

    const first = await checkClientContractConfig()
    expect(first).toBe(true)
    expect(useClientContractStore.getState().upgradeRequired).toBe(false)

    const second = await checkClientContractConfig()
    expect(second).toBe(true)
    expect(useClientContractStore.getState().upgradeRequired).toBe(false)
    expect(getSpy).toHaveBeenCalledTimes(2)
  })
})
