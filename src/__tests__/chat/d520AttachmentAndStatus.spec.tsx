import React from 'react'
import { Linking, Share, StyleSheet } from 'react-native'
import { act, fireEvent, render, waitFor } from '@testing-library/react-native'
import { AttachmentCard } from '../../components/chat/AttachmentCard'
import { ListingBanner } from '../../components/chat/ListingBanner'
import { useToastStore } from '../../store/toastStore'

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}))

jest.mock('expo-image', () => ({
  Image: 'Image',
}))

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'Light' },
}))

const mockDownload = jest.fn()
const mockDirCreate = jest.fn()
jest.mock('expo-file-system', () => {
  class Directory {
    uri: string
    constructor(...parts: unknown[]) {
      this.uri = parts.map((x) => (typeof x === 'string' ? x : (x as { uri: string }).uri)).join('/')
    }
    create(opts?: unknown) {
      mockDirCreate(opts)
    }
  }
  class File {
    uri: string
    constructor(...parts: unknown[]) {
      this.uri = parts.map((x) => (typeof x === 'string' ? x : (x as { uri: string }).uri)).join('/')
    }
    static downloadFileAsync = (...args: unknown[]) => mockDownload(...args)
  }
  return { Directory, File, Paths: { cache: { uri: 'file:///cache' } } }
})

describe('D-522 AttachmentCard: download then system share sheet, Arabic error, busy guard', () => {
  const URL_OK = 'https://res.cloudinary.com/souqone-cloud/raw/upload/v1/chat/doc.pdf'

  beforeEach(() => {
    jest.clearAllMocks()
    useToastStore.setState({ current: null })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('downloads the file to cache and opens the share sheet with the local file once', async () => {
    mockDownload.mockResolvedValue({ uri: 'file:///cache/chat-attachments/1-contract.pdf' })
    const shareSpy = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'dismissedAction', activityType: undefined })
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined)

    const { getByTestId } = await render(
      <AttachmentCard fileName="contract.pdf" fileSize="1.2 MB" fileType="application/pdf" url={URL_OK} isOwn={false} />
    )
    await act(async () => {
      fireEvent.press(getByTestId('chat-attachment-open-btn'))
    })

    expect(mockDownload).toHaveBeenCalledTimes(1)
    expect(mockDownload.mock.calls[0][0]).toBe(URL_OK)
    expect(String(mockDownload.mock.calls[0][1].uri)).toContain('contract.pdf')
    expect(shareSpy).toHaveBeenCalledTimes(1)
    expect(shareSpy).toHaveBeenCalledWith({ url: 'file:///cache/chat-attachments/1-contract.pdf' })
    expect(openSpy).not.toHaveBeenCalled()
    expect(useToastStore.getState().current).toBeNull()
  })

  it('shows an Arabic error toast and never opens Safari when the download fails', async () => {
    mockDownload.mockRejectedValue(new Error('UnableToDownload: 401'))
    const shareSpy = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'dismissedAction', activityType: undefined })
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined)

    const { getByTestId } = await render(
      <AttachmentCard fileName="invoice.pdf" fileType="application/pdf" url={URL_OK} isOwn={true} />
    )
    await act(async () => {
      fireEvent.press(getByTestId('chat-attachment-open-btn'))
    })

    expect(shareSpy).not.toHaveBeenCalled()
    expect(openSpy).not.toHaveBeenCalled()
    expect(useToastStore.getState().current?.kind).toBe('error')
    expect(useToastStore.getState().current?.title).toBe('تعذر فتح الملف. تأكد من الاتصال وحاول مرة أخرى.')
  })

  it('ignores a second tap while the file is downloading (busy state)', async () => {
    let resolveDownload!: (v: { uri: string }) => void
    mockDownload.mockReturnValue(new Promise((resolve) => { resolveDownload = resolve }))
    const shareSpy = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'dismissedAction', activityType: undefined })

    const { getByTestId, queryByTestId } = await render(
      <AttachmentCard fileName="guide.pdf" fileType="application/pdf" url={URL_OK} isOwn={false} />
    )
    await act(async () => {
      fireEvent.press(getByTestId('chat-attachment-open-btn'))
      fireEvent.press(getByTestId('chat-attachment-open-btn'))
    })
    expect(mockDownload).toHaveBeenCalledTimes(1)
    expect(getByTestId('chat-attachment-opening-spinner')).toBeTruthy()

    await act(async () => {
      resolveDownload({ uri: 'file:///cache/chat-attachments/guide.pdf' })
    })
    await waitFor(() => {
      expect(queryByTestId('chat-attachment-opening-spinner')).toBeNull()
    })
    expect(shareSpy).toHaveBeenCalledTimes(1)
  })
})

describe('D-520 Part B: ListingBanner status rendering', () => {
  it('renders SOLD, RENTED, ARCHIVED, SUSPENDED, and ACTIVE/undefined states accurately', async () => {
    const sold = await render(
      <ListingBanner
        listing={{ id: '1', title: 'سيارة 1', dealType: 'SALE', status: 'SOLD' }}
        onPress={jest.fn()}
      />
    )
    expect(sold.getByText('تم البيع')).toBeTruthy()
    expect(StyleSheet.flatten(sold.getByTestId('chat-slim-listing-card').props.style).opacity).toBeLessThan(1)

    const rented = await render(
      <ListingBanner
        listing={{ id: '2', title: 'سيارة 2', dealType: 'RENTAL', status: 'RENTED' }}
        onPress={jest.fn()}
      />
    )
    expect(rented.getByText('تم التأجير')).toBeTruthy()
    expect(StyleSheet.flatten(rented.getByTestId('chat-slim-listing-card').props.style).opacity).toBe(1)

    const archived = await render(
      <ListingBanner
        listing={{ id: '3', title: 'سيارة 3', dealType: 'SALE', status: 'ARCHIVED' }}
        onPress={jest.fn()}
      />
    )
    expect(archived.getByText('غير متاح')).toBeTruthy()
    expect(StyleSheet.flatten(archived.getByTestId('chat-slim-listing-card').props.style).opacity).toBeLessThan(1)

    const suspended = await render(
      <ListingBanner
        listing={{ id: '4', title: 'سيارة 4', dealType: 'SALE', status: 'SUSPENDED' }}
        onPress={jest.fn()}
      />
    )
    expect(suspended.getByText('غير متاح')).toBeTruthy()
    expect(StyleSheet.flatten(suspended.getByTestId('chat-slim-listing-card').props.style).opacity).toBeLessThan(1)

    const active = await render(
      <ListingBanner
        listing={{ id: '5', title: 'سيارة 5', dealType: 'SALE', status: 'ACTIVE' }}
        onPress={jest.fn()}
      />
    )
    expect(active.getByText('للبيع')).toBeTruthy()
    expect(StyleSheet.flatten(active.getByTestId('chat-slim-listing-card').props.style).opacity).toBe(1)

    const absentStatus = await render(
      <ListingBanner
        listing={{ id: '6', title: 'سيارة 6', dealType: 'RENTAL' }}
        onPress={jest.fn()}
      />
    )
    expect(absentStatus.getByText('للإيجار')).toBeTruthy()
    expect(StyleSheet.flatten(absentStatus.getByTestId('chat-slim-listing-card').props.style).opacity).toBe(1)
  })
})
