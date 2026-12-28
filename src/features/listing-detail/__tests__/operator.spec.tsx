import React from 'react'
import { Share, StyleSheet } from 'react-native'
import { act, fireEvent, render, screen, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { equipmentApi } from '../../../api/equipment'
import { favoritesApi } from '../../../api/favorites'
import { reviewsApi } from '../../../api/reviews'
import { useAuthStore } from '../../../store/authStore'
import { useToastStore } from '../../../store/toastStore'
import { OperatorDetailPage } from '../pages/OperatorDetailPage'
import type { OperatorDetailApi } from '../../../types/operatorDetailApi.types'
import { OPERATOR, OWNER } from './sectionFixtures'

const mockPush = jest.fn()
jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  usePathname: () => '/equipment/operators/op-1',
  useRouter: () => ({ push: mockPush, back: jest.fn(), canGoBack: () => true }),
  router: { push: jest.fn() },
}))
jest.mock('../../../api/equipment', () => ({
  equipmentApi: {
    getOperatorById: jest.fn(),
    getSimilarOperators: jest.fn(),
    getOperators: jest.fn(),
    deleteOperator: jest.fn(),
    cancelOperatorDeletionRequest: jest.fn(),
  },
}))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(), add: jest.fn(), getAll: jest.fn() } }))
jest.mock('../../../api/reviews', () => ({ reviewsApi: { getSummary: jest.fn(), getByEntity: jest.fn() } }))

const answer = (data: unknown) => Promise.resolve({ data }) as never
const failWith = (status: number) =>
  Promise.reject(Object.assign(new Error('failed'), { isAxiosError: true, response: { status } })) as never


const review = (n: number) => ({
  id: `rev-${n}`,
  rating: 5,
  comment: `تعليق ${n}`,
  reviewerId: `u-${n}`,
  reviewer: { id: `u-${n}`, username: `user${n}`, displayName: `مقيّم ${n}` },
  createdAt: new Date().toISOString(),
})

function signIn(id: string | null, phone: string | null = '+96890000000') {
  useAuthStore.setState({ user: id ? ({ id, phone } as never) : null, isLoggedIn: id !== null })
}

function openPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  return render(
    <QueryClientProvider client={client}>
      <OperatorDetailPage id="op-1" />
    </QueryClientProvider>,
  )
}

async function open(overrides: Partial<OperatorDetailApi> = {}) {
  jest.mocked(equipmentApi.getOperatorById).mockImplementation(() => answer({ ...OPERATOR, ...overrides }))
  await openPage()
  return within(await screen.findByTestId('detail-profile'))
}

/** Answers the question on the screen with its yes. */
async function confirm() {
  await act(async () => {
    useToastStore.getState().resolveDecision('confirm')
  })
}

beforeEach(() => {
  jest.clearAllMocks()
  signIn('visitor-1')
  useToastStore.setState({ current: null, activeDecision: null, decisionQueue: [] })
  jest.mocked(equipmentApi.getSimilarOperators).mockImplementation(() => answer([]))
  jest.mocked(favoritesApi.ids).mockImplementation(() => answer([]))
  jest.mocked(reviewsApi.getSummary).mockImplementation(() => answer({ averageRating: 4.9, reviewCount: 32 }))
  jest.mocked(reviewsApi.getByEntity).mockImplementation(() => answer([1, 2, 3, 4].map(review)))
})

describe('the page of an operator', () => {
  it('says who they are, online or not, with their years, rating and views', async () => {
    const who = await open()
    expect(who.getByText('خميس السيابي')).toBeTruthy()
    expect(who.getByText('• متصل الآن', { exact: false })).toBeTruthy()
    expect(who.getByTestId('detail-profile-online')).toBeTruthy()
    expect(who.getByLabelText('11 سنة خبرة')).toBeTruthy()
    expect(who.getByLabelText('4.9 32 تقييم')).toBeTruthy()
    expect(who.getByLabelText('438 مشاهدة')).toBeTruthy()
    expect(screen.getByTestId('detail-profile-cover')).toBeTruthy()
    expect(screen.queryByTestId('detail-summary')).toBeNull()
    expect(screen.queryByTestId('detail-seller')).toBeNull()
  })

  it('counts their years, ratings and views as Arabic counts them', async () => {
    const who = await open({ experienceYears: 8, averageRating: 4.9, reviewCount: 5, viewCount: 7 })
    expect(who.getByLabelText('8 سنوات خبرة')).toBeTruthy()
    expect(who.getByLabelText('4.9 5 تقييمات')).toBeTruthy()
    expect(who.getByLabelText('7 مشاهدات')).toBeTruthy()
  })

  it('shows what they do, their papers, their wages and three of the reviews', async () => {
    await open()
    expect(within(screen.getByTestId('detail-availability')).getByText('متاح للعمل الآن')).toBeTruthy()
    expect(within(screen.getByTestId('detail-description')).getByText('نبذة')).toBeTruthy()
    expect(within(screen.getByTestId('detail-certificates')).getByText('رخصة قيادة معدات ثقيلة')).toBeTruthy()
    const wages = within(screen.getByTestId('detail-rates'))
    expect(wages.getByLabelText('بالساعة: 4 ر.ع')).toBeTruthy()
    expect(wages.getByLabelText('باليوم: 28 ر.ع')).toBeTruthy()
    const reviews = within(await screen.findByTestId('detail-reviews'))
    expect(reviews.getByText('تعليق 3')).toBeTruthy()
    expect(reviews.queryByText('تعليق 4')).toBeNull()
    await fireEvent.press(reviews.getByTestId('btn-reviews-all'))
    expect(mockPush).toHaveBeenCalledWith('/reviews/op-1?type=OPERATOR_LISTING')
  })

  it('says under their words which machines they work on, each once, and what else they do', async () => {
    await open({ equipmentTypes: ['EXCAVATOR', 'CRANE', 'EXCAVATOR'], specializations: ['حفر أساسات', 'تسوية أراضي'] })
    const about = within(screen.getByTestId('detail-description'))
    expect(about.getByLabelText('أنواع المعدات: حفار، رافعة')).toBeTruthy()
    expect(about.getByLabelText('التخصصات: حفر أساسات، تسوية أراضي')).toBeTruthy()
  })

  it('says them under «نبذة» when they wrote nothing about themselves', async () => {
    await open({ description: '' })
    const about = within(screen.getByTestId('detail-description'))
    expect(about.getByText('نبذة')).toBeTruthy()
    expect(about.getByLabelText('أنواع المعدات: حفار')).toBeTruthy()
  })

  it('takes a rating of the operator, on the operator’s own reviews', async () => {
    await open()
    const rating = within(await screen.findByTestId('detail-rating'))
    expect(rating.getByText('تقييم المشغّل')).toBeTruthy()
    await fireEvent.press(rating.getByTestId('btn-rate-seller'))
    expect(mockPush).toHaveBeenCalledWith('/reviews/op-1?type=OPERATOR_LISTING&write=true')
  })

  it('opens an uploaded paper over the page', async () => {
    await open()
    expect(screen.queryByTestId('viewer-top-bar')).toBeNull()
    await fireEvent.press(screen.getByTestId('detail-certificate-cert-doc-1'))
    expect(screen.getByTestId('viewer-top-bar')).toBeTruthy()
  })

  it('builds no card for what the operator did not give', async () => {
    jest.mocked(reviewsApi.getByEntity).mockImplementation(() => answer([]))
    await open({ equipmentTypes: [], specializations: [], certifications: [], dailyRate: null, hourlyRate: null, description: '' })
    for (const card of ['detail-certificates', 'detail-rates', 'detail-description', 'detail-reviews']) {
      expect(screen.queryByTestId(card)).toBeNull()
    }
  })

  it('offers other operators under it', async () => {
    jest.mocked(equipmentApi.getSimilarOperators).mockImplementation(() => answer([{ ...OPERATOR, id: 'op-2', user: { id: 'owner-2', username: 'yousef', displayName: 'يوسف الكعبي' } }]))
    await open()
    const similar = within(await screen.findByTestId('detail-similar'))
    expect(similar.getByText('مشغّلون مشابهون')).toBeTruthy()
    expect(similar.getByText('يوسف الكعبي', { includeHiddenElements: true })).toBeTruthy()
  })

  it('warns of nothing on a profile made long ago: a person does not go out of date', async () => {
    await open({ createdAt: '2025-01-01T00:00:00.000Z' })
    expect(screen.queryByTestId('detail-notice-warning')).toBeNull()
  })

  it('reports the profile as a profile, on the button and on the sheet', async () => {
    await open()
    await fireEvent.press(screen.getByLabelText('الإبلاغ عن الملف'))
    expect(screen.getAllByText('الإبلاغ عن الملف')).toHaveLength(2)
    expect(screen.queryByText('الإبلاغ عن الإعلان')).toBeNull()
  })

  it('holds a cover and a profile card in place while it is read, not an ad’s photo', async () => {
    jest.mocked(equipmentApi.getOperatorById).mockReturnValue(new Promise(() => {}) as never)
    await openPage()
    expect(screen.getByTestId('detail-profile-cover')).toBeTruthy()
    expect(screen.getByTestId('detail-loading-profile')).toBeTruthy()
    expect(screen.queryByTestId('detail-loading-photo')).toBeNull()
  })

  it('says that a profile that is gone is gone, and offers other operators', async () => {
    jest.mocked(equipmentApi.getOperatorById).mockImplementation(() => failWith(404))
    jest.mocked(equipmentApi.getOperators).mockImplementation(() => answer([{ ...OPERATOR, id: 'op-2' }]))
    await openPage()
    await screen.findByTestId('detail-state-notFound')
    expect(screen.getByText('ملف المشغّل')).toBeTruthy()
    expect(screen.getByText('الملف غير متاح حالياً')).toBeTruthy()
    expect(await screen.findByText('مشغّلون قد يناسبونك')).toBeTruthy()
    expect(screen.getByText('ربما حذف المشغّل ملفه أو أوقف ظهوره. شاهد مشغّلين آخرين بالأسفل.')).toBeTruthy()
  })

  it('shares the operator’s own link', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined })
    await open()
    await fireEvent.press(screen.getByTestId('btn-detail-share'))
    expect(share).toHaveBeenCalledWith({ message: expect.stringContaining('/s/operator/op-1') })
  })
})

describe('the owner on their operator page', () => {
  beforeEach(() => signIn(OWNER))

  it('tells them that the admins hid their profile, and calls it a profile', async () => {
    await open({ hiddenByModeration: true })
    expect(screen.getByText('ملفك مخفي من إدارة سوق ون')).toBeTruthy()
  })

  it.each([
    ['warned about', { hiddenByModeration: true }, ['notice', 'profile', 'owner-strip'], false],
    ['left alone', {}, ['profile', 'owner-strip'], true],
  ])('stands their card clear of a notice when they are %s, and over the cover when not', async (_how, row, order, overCover) => {
    await open(row)
    const cards = screen.getAllByTestId(/^detail-(notice-|profile$|owner-strip$)/)
    expect(cards.map(({ props }) => String(props.testID).replace('detail-', '').replace(/^notice-.*/, 'notice'))).toEqual(order)
    const { marginTop } = StyleSheet.flatten(screen.getByTestId('detail-profile').props.style)
    expect(Number(marginTop) < 0).toBe(overCover)
  })

  it('reads «ملفك», changes availability and asks for deletion from the bar, and rates nothing', async () => {
    await open()
    expect(within(screen.getByTestId('detail-owner-strip')).getByText('ملفك')).toBeTruthy()
    const bar = within(screen.getByTestId('detail-owner-bar'))
    expect(bar.getByTestId('btn-owner-edit')).toBeTruthy()
    expect(bar.getByText('غير متاح حالياً')).toBeTruthy()
    expect(bar.queryByTestId('btn-owner-manage-status')).toBeNull()
    expect(screen.queryByTestId('detail-rating')).toBeNull()
    expect(screen.queryByTestId('nav-favorite-button')).toBeNull()
    expect(screen.queryByTestId('detail-pending-deletion')).toBeNull()
    expect(screen.queryByTestId('btn-cancel-deletion')).toBeNull()
  })

  it('sends the deletion request after asking, and says so', async () => {
    jest.mocked(equipmentApi.deleteOperator).mockImplementation(() => answer({}))
    await open()
    await fireEvent.press(screen.getByTestId('btn-owner-delete'))
    expect(equipmentApi.deleteOperator).not.toHaveBeenCalled()
    await confirm()
    expect(equipmentApi.deleteOperator).toHaveBeenCalledWith('op-1')
    expect(useToastStore.getState().current?.title).toBe('تم إرسال طلب الحذف')
  })

  it('takes a waiting deletion request back from its card', async () => {
    jest.mocked(equipmentApi.cancelOperatorDeletionRequest).mockImplementation(() => answer({}))
    await open({ pendingDeletionRequest: { id: 'req-9', status: 'PENDING', createdAt: new Date().toISOString() } })
    const bar = within(screen.getByTestId('detail-owner-bar'))
    expect(bar.queryByTestId('btn-owner-cancelDeletion')).toBeNull()
    expect(bar.queryByText('إلغاء طلب الحذف')).toBeNull()
    await fireEvent.press(screen.getByTestId('btn-cancel-deletion'))
    await confirm()
    expect(equipmentApi.cancelOperatorDeletionRequest).toHaveBeenCalledWith('req-9')
  })

  it('offers no way back once the server would refuse it', async () => {
    await open({ pendingDeletionRequest: { id: 'req-9', status: 'PENDING', createdAt: '2026-10-01T00:00:00.000Z' } })
    expect(screen.getByText('طلب حذف الملف قيد المراجعة')).toBeTruthy()
    expect(screen.queryByTestId('btn-cancel-deletion')).toBeNull()
  })

  it('opens the edit form, and asks for a phone first when there is none', async () => {
    await open()
    await fireEvent.press(screen.getByTestId('btn-owner-edit'))
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/equipment/operators/edit/[id]', params: { id: 'op-1' } })

    mockPush.mockClear()
    await act(async () => signIn(OWNER, null))
    await fireEvent.press(screen.getByTestId('btn-owner-edit'))
    expect(useToastStore.getState().activeDecision?.title).toBe('إضافة رقم الهاتف مطلوبة')
    expect(mockPush).not.toHaveBeenCalled()
  })
})
