import React from 'react'
import { render, waitFor } from '@testing-library/react-native'
import { VoiceRecorder } from '../../components/chat/VoiceRecorder'
import { toastService } from '../../store/toastStore'

const callOrder: string[] = []
const mockPrepareToRecordAsync = jest.fn(async () => {
  callOrder.push('prepareToRecordAsync')
})
const mockRecord = jest.fn(() => {
  callOrder.push('record')
})
const mockStop = jest.fn(async () => {})
const mockRequestPermissions = jest.fn()
const mockSetAudioModeAsync = jest.fn(async (mode: { allowsRecording?: boolean }) => {
  callOrder.push(`setAudioModeAsync:${Boolean(mode.allowsRecording)}`)
})

jest.mock('expo-audio', () => ({
  useAudioRecorder: () => ({
    prepareToRecordAsync: mockPrepareToRecordAsync,
    record: mockRecord,
    stop: mockStop,
    uri: 'file:///voice.m4a',
  }),
  useAudioRecorderState: () => ({ isRecording: false }),
  RecordingPresets: { HIGH_QUALITY: {} },
  requestRecordingPermissionsAsync: (...args: unknown[]) => mockRequestPermissions(...args),
  setAudioModeAsync: (mode: { allowsRecording?: boolean }) => mockSetAudioModeAsync(mode),
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}))

jest.mock('../../store/toastStore', () => ({
  toastService: {
    show: jest.fn(),
    confirm: jest.fn(),
  },
}))

jest.mock('../../utils/safeLog', () => ({
  logError: jest.fn(),
}))

describe('D-516 VoiceRecorder', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    callOrder.length = 0
    mockRequestPermissions.mockResolvedValue({ granted: true, status: 'granted', canAskAgain: true })
  })

  it('(a) configures audio mode and calls prepareToRecordAsync before recorder.record()', async () => {
    const onCancel = jest.fn()
    await render(<VoiceRecorder onSend={jest.fn()} onCancel={onCancel} />)

    await waitFor(() => {
      expect(mockRecord).toHaveBeenCalledTimes(1)
    })

    expect(mockSetAudioModeAsync).toHaveBeenCalledWith({
      allowsRecording: true,
      playsInSilentMode: true,
    })
    expect(mockPrepareToRecordAsync).toHaveBeenCalledTimes(1)
    expect(callOrder).toEqual([
      'setAudioModeAsync:true',
      'prepareToRecordAsync',
      'record',
    ])
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('(b) shows user-visible error toast and calls onCancel when prepareToRecordAsync or record throws', async () => {
    mockPrepareToRecordAsync.mockRejectedValueOnce(new Error('AVAudioSession failure'))
    const onCancel = jest.fn()

    await render(<VoiceRecorder onSend={jest.fn()} onCancel={onCancel} />)

    await waitFor(() => {
      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    expect(toastService.show).toHaveBeenCalledWith({
      kind: 'error',
      title: 'تعذّر بدء التسجيل الصوتي، حاول مرة أخرى.',
    })
    expect(mockRecord).not.toHaveBeenCalled()
  })

  it('(c) shows permission error / settings prompt when microphone permission is denied and cancels', async () => {
    mockRequestPermissions.mockResolvedValueOnce({
      granted: false,
      status: 'denied',
      canAskAgain: true,
    })
    const onCancel = jest.fn()

    await render(<VoiceRecorder onSend={jest.fn()} onCancel={onCancel} />)

    await waitFor(() => {
      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    expect(toastService.show).toHaveBeenCalledWith({
      kind: 'error',
      title: 'يرجى السماح بالوصول إلى الميكروفون لتسجيل الرسائل الصوتية.',
    })
    expect(mockRecord).not.toHaveBeenCalled()

    // Also test blocked (canAskAgain: false) -> toastService.confirm with open settings
    jest.clearAllMocks()
    mockRequestPermissions.mockResolvedValueOnce({
      granted: false,
      status: 'denied',
      canAskAgain: false,
    })
    const onCancelBlocked = jest.fn()
    await render(<VoiceRecorder onSend={jest.fn()} onCancel={onCancelBlocked} />)

    await waitFor(() => {
      expect(onCancelBlocked).toHaveBeenCalledTimes(1)
    })
    expect(toastService.confirm).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'إذن الميكروفون مطلوب',
        confirmLabel: 'فتح الإعدادات',
      })
    )
    expect(mockRecord).not.toHaveBeenCalled()
  })
})
