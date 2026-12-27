import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { locationsApi } from '../../../api/locations'
import type { GpsState } from '../../../components/location/GpsRow'
import { HomeLocationSheet } from '../location/HomeLocationSheet'

jest.mock('../../../api/locations', () => ({ locationsApi: { getGovernorates: jest.fn(), getWilayas: jest.fn() } }))
jest.mock('../../../components/ui/ModalToastHost', () => ({ ModalToastHost: () => null }))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

const GOVERNORATES = [
  { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
  { id: 2, nameAr: 'ظفار', nameEn: 'Dhofar' },
]
const WILAYAS: Record<number, { id: number; nameAr: string; nameEn: string; governorateId: number }[]> = {
  1: [
    { id: 7, nameAr: 'السيب', nameEn: 'Seeb', governorateId: 1 },
    { id: 8, nameAr: 'بوشر', nameEn: 'Bawshar', governorateId: 1 },
  ],
  2: [{ id: 9, nameAr: 'صلالة', nameEn: 'Salalah', governorateId: 2 }],
}

const does = {
  onClose: jest.fn(),
  onShowChooser: jest.fn(),
  onLocate: jest.fn(),
  onOpenSettings: jest.fn(),
  onPickWilaya: jest.fn(),
}

function sheet(over: Partial<React.ComponentProps<typeof HomeLocationSheet>>) {
  return <HomeLocationSheet mode="chooser" gps="idle" governorateId={null} wilayaId={null} {...does} {...over} />
}
async function openSheet(over: Parameters<typeof sheet>[0] = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  return render(sheet(over), {
    wrapper: ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  })
}

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(locationsApi.getGovernorates).mockResolvedValue(GOVERNORATES)
  jest.mocked(locationsApi.getWilayas).mockImplementation(async (id) => WILAYAS[id])
})

describe('the word about location on the first open', () => {
  it('has three answers', async () => {
    const { rerender } = await openSheet({ mode: null })
    await rerender(sheet({ mode: 'intro' }))
    expect(screen.getByRole('header', { name: 'اعرض الأقرب إليك' })).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'استخدم موقعي' }))
    expect(does.onLocate).toHaveBeenCalledTimes(1)
    await fireEvent.press(screen.getByRole('button', { name: 'اختر الولاية' }))
    expect(does.onShowChooser).toHaveBeenCalledTimes(1)
    await fireEvent.press(screen.getByRole('button', { name: 'ليس الآن' }))
    expect(does.onClose).toHaveBeenCalledTimes(1)
  })
})

describe('the row of "my current location"', () => {
  it.each<[GpsState, string]>([
    ['idle', 'تحديد تلقائي عبر GPS'],
    ['inUse', 'مستخدم الآن'],
  ])('%s: is pressed whole', async (gps, words) => {
    await openSheet({ gps })
    await fireEvent.press(screen.getByRole('button', { name: `موقعي الحالي، ${words}` }))
    expect(does.onLocate).toHaveBeenCalledTimes(1)
  })

  it('waits while the phone is looking', async () => {
    await openSheet({ gps: 'locating' })
    const row = screen.getByRole('button', { name: 'موقعي الحالي، جارٍ تحديد موقعك', busy: true })
    await fireEvent.press(row)
    expect(does.onLocate).not.toHaveBeenCalled()
  })

  it.each<[GpsState, string, string, 'onOpenSettings' | 'onLocate']>([
    ['blocked', 'إذن الموقع مرفوض', 'فتح الإعدادات', 'onOpenSettings'],
    ['off', 'خدمة الموقع مغلقة', 'فتح الإعدادات', 'onOpenSettings'],
    ['notFound', 'تعذّر تحديد موقعك', 'إعادة المحاولة', 'onLocate'],
    ['outside', 'موقعك خارج عُمان', 'إعادة المحاولة', 'onLocate'],
  ])('%s: says what is wrong beside the way out, over the wilayas', async (gps, words, button, wayOut) => {
    await openSheet({ gps })
    expect(screen.getByText(words)).toBeTruthy()
    expect(await screen.findByText('ظفار')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: button }))
    expect(does[wayOut]).toHaveBeenCalledTimes(1)
  })
})

describe('the wilayas', () => {
  it('stand under their governorate, which reads them when it opens', async () => {
    await openSheet()
    await fireEvent.press(await screen.findByRole('button', { name: 'ظفار', expanded: false }))
    expect(jest.mocked(locationsApi.getWilayas).mock.calls).toEqual([[2]])
    await fireEvent.press(await screen.findByRole('button', { name: 'صلالة' }))
    expect(does.onPickWilaya).toHaveBeenCalledWith({
      wilayaId: 9,
      wilayaName: 'صلالة',
      governorateId: 2,
      governorateName: 'ظفار',
    })
    await fireEvent.press(screen.getByRole('button', { name: 'ظفار', expanded: true }))
    expect(screen.queryByText('صلالة')).toBeNull()
  })

  it('open on the governorate of the place now, with the picked one marked', async () => {
    await openSheet({ governorateId: 1, wilayaId: 7 })
    expect(await screen.findByRole('button', { name: 'السيب', selected: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'بوشر', selected: false })).toBeTruthy()
  })

  it('can be asked for again when they did not come', async () => {
    jest.mocked(locationsApi.getGovernorates).mockRejectedValueOnce(new Error('down'))
    await openSheet()
    expect(await screen.findByText('تعذّر تحميل الولايات')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(await screen.findByText('مسقط')).toBeTruthy()
  })
})

it('closes from its button and from the page behind it, and draws nothing while closed', async () => {
  const { rerender } = await openSheet()
  await fireEvent.press(screen.getByRole('button', { name: 'إغلاق' }))
  await fireEvent.press(screen.getByTestId('home-location-backdrop'))
  expect(does.onClose).toHaveBeenCalledTimes(2)
  await rerender(sheet({ mode: null }))
  expect(screen.queryByTestId('home-location-sheet')).toBeNull()
  expect(locationsApi.getGovernorates).toHaveBeenCalledTimes(1)
})
