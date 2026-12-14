import React from 'react'
import { render, waitFor } from '@testing-library/react-native'
import SubscriptionScreen from '../../app/profile/subscription'
import appConfig from '../../app.json'
import easConfig from '../../eas.json'

const mockReplace = jest.fn()
let mockPaymentsEnabled = false

jest.mock('../constants/features', () => ({
  FEATURES: {
    JOBS_ENABLED: false,
    TRANSPORT_ENABLED: false,
    get PAYMENTS_ENABLED() {
      return mockPaymentsEnabled
    },
  },
}))

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: (...args: unknown[]) => mockReplace(...args),
    back: jest.fn(),
  },
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}))

jest.mock('../components/ui/AppHeader', () => ({
  AppHeader: ({ title }: { title?: string }) => {
    const ReactLib = require('react')
    const { Text } = require('react-native')
    return ReactLib.createElement(Text, { testID: 'mock-app-header' }, title)
  },
}))

jest.mock('../api/payments', () => ({
  paymentsApi: {
    subscribe: jest.fn(),
  },
}))

jest.mock('../store/toastStore', () => ({
  toastService: {
    show: jest.fn(),
  },
}))

type PluginTuple = [string, Record<string, unknown>]
type PluginEntry = string | PluginTuple

function findPluginOptions(name: string): Record<string, unknown> | undefined {
  const plugins = appConfig.expo.plugins as PluginEntry[]
  const entry = plugins.find((p): p is PluginTuple => Array.isArray(p) && p[0] === name)
  return entry?.[1]
}

function findPluginIndex(name: string): number {
  const plugins = appConfig.expo.plugins as PluginEntry[]
  return plugins.findIndex((p) => (Array.isArray(p) ? p[0] === name : p === name))
}

function hasArabicAndEnglish(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const hasArabic = /[\u0600-\u06FF]/.test(value)
  const hasEnglishSentence = /[A-Za-z]+\s+[A-Za-z]+\s+[A-Za-z]+/.test(value)
  return hasArabic && hasEnglishSentence
}

describe('D-410: iOS store-readiness small changes', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Subscription route gating (app/profile/subscription.tsx)', () => {
    it('keeps real FEATURES.PAYMENTS_ENABLED=false in src/constants/features.ts', () => {
      const actual = jest.requireActual('../constants/features') as {
        FEATURES: { PAYMENTS_ENABLED: boolean }
      }
      expect(actual.FEATURES.PAYMENTS_ENABLED).toBe(false)
    })

    it('redirects to /(tabs)/profile and renders nothing when FEATURES.PAYMENTS_ENABLED is false', async () => {
      mockPaymentsEnabled = false

      const screen = await render(<SubscriptionScreen />)

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/(tabs)/profile')
      })
      expect(screen.queryByText('الاشتراك المميز')).toBeNull()
      expect(screen.queryByText('بريميوم')).toBeNull()
      expect(screen.queryByText('إيليت')).toBeNull()
      expect(screen.queryByText('اشتراك الآن')).toBeNull()
    })

    it('renders the subscription screen without redirecting when FEATURES.PAYMENTS_ENABLED is mocked true', async () => {
      mockPaymentsEnabled = true

      const screen = await render(<SubscriptionScreen />)

      expect(mockReplace).not.toHaveBeenCalled()
      expect(screen.getByText('الاشتراك المميز')).toBeTruthy()
      expect(screen.getByText('الأساسية')).toBeTruthy()
      expect(screen.getByText('بريميوم')).toBeTruthy()
      expect(screen.getByText('إيليت')).toBeTruthy()
    })
  })

  describe('app.json iOS permission plugins', () => {
    it('configures expo-location for When-In-Use only with Always and background disabled and a bilingual Motion purpose string', () => {
      const opts = findPluginOptions('expo-location')
      expect(opts).toBeDefined()
      expect(hasArabicAndEnglish(opts?.locationWhenInUsePermission)).toBe(true)
      expect(String(opts?.locationWhenInUsePermission)).not.toMatch(/always/i)
      // The smart home orders listings by distance, so the reason names it in both languages.
      expect(String(opts?.locationWhenInUsePermission)).toMatch(/الصفحة الرئيسية/)
      expect(String(opts?.locationWhenInUsePermission)).toMatch(/home screen/)
      expect(opts?.locationAlwaysAndWhenInUsePermission).toBe(false)
      expect(opts?.locationAlwaysPermission).toBe(false)
      expect(hasArabicAndEnglish(opts?.motionUsagePermission)).toBe(true)
      expect(opts?.isIosBackgroundLocationEnabled).toBe(false)
    })

    it('configures expo-audio with bilingual microphonePermission and no background modes after expo-image-picker', () => {
      const opts = findPluginOptions('expo-audio')
      expect(opts).toBeDefined()
      expect(hasArabicAndEnglish(opts?.microphonePermission)).toBe(true)
      expect(opts?.enableBackgroundPlayback).toBe(false)
      expect(opts?.enableBackgroundRecording).toBe(false)
      expect(findPluginIndex('expo-audio')).toBeGreaterThan(findPluginIndex('expo-image-picker'))
    })

    it('configures expo-image-picker with bilingual photosPermission and cameraPermission without blocking RECORD_AUDIO', () => {
      const opts = findPluginOptions('expo-image-picker')
      expect(opts).toBeDefined()
      expect(hasArabicAndEnglish(opts?.photosPermission)).toBe(true)
      expect(hasArabicAndEnglish(opts?.cameraPermission)).toBe(true)
      expect(opts?.microphonePermission).not.toBe(false)
    })
  })

  describe('eas.json store build configuration', () => {
    it('sets production channel, Xcode 26 SDK 57 iOS image, and submit.production.ios has only the public ascAppId and no credentials', () => {
      expect(easConfig.build.production.channel).toBe('production')
      expect(easConfig.build.production.autoIncrement).toBe(true)
      expect(easConfig.build.production.ios.image).toBe('macos-tahoe-26.5-xcode-26.6')

      const iosSubmit = easConfig.submit.production.ios as Record<string, unknown>
      expect(iosSubmit).toBeDefined()
      for (const secretKey of [
        'appleId',
        'ascApiKeyPath',
        'ascApiKeyId',
        'ascApiKeyIssuerId',
        'appleTeamId',
      ]) {
        expect(iosSubmit[secretKey]).toBeUndefined()
      }
      expect(iosSubmit.ascAppId).toBe('6841647801')
      expect(typeof iosSubmit.ascAppId).toBe('string')
      expect(Object.keys(iosSubmit)).toEqual(['ascAppId'])
    })
  })
})
