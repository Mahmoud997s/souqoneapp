import React from 'react'
import { Linking, StyleSheet } from 'react-native'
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

describe('D-520 Part A: AttachmentCard in-app preflight, Arabic error & busy guard', () => {
  const originalFetch = global.fetch

  beforeEach(() => {
    jest.clearAllMocks()
    useToastStore.setState({ current: null })
  })

  afterEach(() => {
    global.fetch = originalFetch
    jest.restoreAllMocks()
  })

  it('opens file URL via Linking.openURL once when preflight HEAD returns 200', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200 })
    global.fetch = fetchMock as unknown as typeof fetch
    const canOpenSpy = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true)
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined)

    const { getByTestId } = await render(
      <AttachmentCard
        fileName="contract.pdf"
        fileSize="1.2 MB"
        fileType="application/pdf"
        url="https://res.cloudinary.com/souqone-cloud/raw/upload/v1/chat/doc.pdf"
        isOwn={false}
      />
    )

    await act(async () => {
      fireEvent.press(getByTestId('chat-attachment-open-btn'))
    })

    expect(fetchMock).toHaveBeenCalledWith(
      'https://res.cloudinary.com/souqone-cloud/raw/upload/v1/chat/doc.pdf',
      { method: 'HEAD' }
    )
    expect(canOpenSpy).toHaveBeenCalledTimes(1)
    expect(openSpy).toHaveBeenCalledTimes(1)
    expect(openSpy).toHaveBeenCalledWith(
      'https://res.cloudinary.com/souqone-cloud/raw/upload/v1/chat/doc.pdf'
    )
    expect(useToastStore.getState().current).toBeNull()
  })

  it('shows Arabic error toast and does not call Linking.openURL on non-2xx or network failure', async () => {
    const fetchMock = jest.fn().mockResolvedValueOnce({ ok: false, status: 401 })
    global.fetch = fetchMock as unknown as typeof fetch
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined)

    const { getByTestId } = await render(
      <AttachmentCard
        fileName="invoice.pdf"
        fileType="application/pdf"
        url="https://res.cloudinary.com/souqone-cloud/raw/upload/v1/chat/fail.pdf"
        isOwn={true}
      />
    )

    await act(async () => {
      fireEvent.press(getByTestId('chat-attachment-open-btn'))
    })

    expect(openSpy).not.toHaveBeenCalled()
    expect(useToastStore.getState().current?.kind).toBe('error')
    expect(useToastStore.getState().current?.title).toBe(
      'تعذر فتح الملف. تأكد من الاتصال وحاول مرة أخرى.'
    )

    // Network rejection path
    useToastStore.setState({ current: null })
    fetchMock.mockRejectedValueOnce(new Error('Network error'))

    await act(async () => {
      fireEvent.press(getByTestId('chat-attachment-open-btn'))
    })

    expect(openSpy).not.toHaveBeenCalled()
    expect(useToastStore.getState().current?.title).toBe(
      'تعذر فتح الملف. تأكد من الاتصال وحاول مرة أخرى.'
    )
  })

  it('ignores double-tap while opening is in progress (busy state)', async () => {
    let resolveFetch!: (val: { ok: boolean; status: number }) => void
    const pendingFetch = new Promise<{ ok: boolean; status: number }>((resolve) => {
      resolveFetch = resolve
    })
    const fetchMock = jest.fn().mockReturnValue(pendingFetch)
    global.fetch = fetchMock as unknown as typeof fetch
    jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true)
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined)

    const { getByTestId, queryByTestId } = await render(
      <AttachmentCard
        fileName="guide.pdf"
        fileType="application/pdf"
        url="https://res.cloudinary.com/souqone-cloud/raw/upload/v1/chat/guide.pdf"
        isOwn={false}
      />
    )

    await act(async () => {
      fireEvent.press(getByTestId('chat-attachment-open-btn'))
      fireEvent.press(getByTestId('chat-attachment-open-btn'))
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(getByTestId('chat-attachment-opening-spinner')).toBeTruthy()

    await act(async () => {
      resolveFetch({ ok: true, status: 200 })
    })

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledTimes(1)
      expect(queryByTestId('chat-attachment-opening-spinner')).toBeNull()
    })
  })
})

describe('D-520 Part B: ListingBanner status rendering', () => {
  it('renders SOLD, RENTED, ARCHIVED, SUSPENDED, and ACTIVE/undefined states accurately', async () => {
    const sold = await render(
      <ListingBanner
        listing={{ id: '1', title: 'سيارة 1', listingType: 'SALE', status: 'SOLD' }}
        onPress={jest.fn()}
      />
    )
    expect(sold.getByText('تم البيع')).toBeTruthy()
    expect(StyleSheet.flatten(sold.getByTestId('chat-slim-listing-card').props.style).opacity).toBeLessThan(1)

    const rented = await render(
      <ListingBanner
        listing={{ id: '2', title: 'سيارة 2', listingType: 'RENTAL', status: 'RENTED' }}
        onPress={jest.fn()}
      />
    )
    expect(rented.getByText('تم التأجير')).toBeTruthy()
    expect(StyleSheet.flatten(rented.getByTestId('chat-slim-listing-card').props.style).opacity).toBe(1)

    const archived = await render(
      <ListingBanner
        listing={{ id: '3', title: 'سيارة 3', listingType: 'SALE', status: 'ARCHIVED' }}
        onPress={jest.fn()}
      />
    )
    expect(archived.getByText('غير متاح')).toBeTruthy()
    expect(StyleSheet.flatten(archived.getByTestId('chat-slim-listing-card').props.style).opacity).toBeLessThan(1)

    const suspended = await render(
      <ListingBanner
        listing={{ id: '4', title: 'سيارة 4', listingType: 'SALE', status: 'SUSPENDED' }}
        onPress={jest.fn()}
      />
    )
    expect(suspended.getByText('غير متاح')).toBeTruthy()
    expect(StyleSheet.flatten(suspended.getByTestId('chat-slim-listing-card').props.style).opacity).toBeLessThan(1)

    const active = await render(
      <ListingBanner
        listing={{ id: '5', title: 'سيارة 5', listingType: 'SALE', status: 'ACTIVE' }}
        onPress={jest.fn()}
      />
    )
    expect(active.getByText('للبيع')).toBeTruthy()
    expect(StyleSheet.flatten(active.getByTestId('chat-slim-listing-card').props.style).opacity).toBe(1)

    const absentStatus = await render(
      <ListingBanner
        listing={{ id: '6', title: 'سيارة 6', listingType: 'RENTAL' }}
        onPress={jest.fn()}
      />
    )
    expect(absentStatus.getByText('للإيجار')).toBeTruthy()
    expect(StyleSheet.flatten(absentStatus.getByTestId('chat-slim-listing-card').props.style).opacity).toBe(1)
  })
})
