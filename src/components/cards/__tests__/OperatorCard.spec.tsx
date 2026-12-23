import React from 'react'
import { Linking, Text } from 'react-native'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { chatApi } from '../../../api/chat'
import { contactApi } from '../../../api/contact'
import { favoritesApi } from '../../../api/favorites'
import { loginRoute } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { mapOperatorToCard } from '../../../utils/mappers'
import { CardPressFeedbackProvider } from '../../ui/cardPressFeedback'
import { CardMotionListProvider } from '../../ui/motion/CardMotionList'
import { getOperatorCardModel } from '../model/operatorCardModel'
import { OperatorCard } from '../OperatorCard'
import { OperatorCardSkeleton } from '../OperatorCardSkeleton'

const mockRouter = { push: jest.fn() }
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, router: { push: jest.fn() } }))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(), add: jest.fn() } }))
jest.mock('../../../api/chat', () => ({ chatApi: { createRoom: jest.fn() } }))
jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(async () => undefined), ImpactFeedbackStyle: { Light: 'light' } }))
jest.mock('../../../api/contact', () => ({ contactApi: { getContact: jest.fn() } }))
jest.mock('expo-image', () => ({ Image: (props: object) => jest.requireActual('react').createElement('Image', props) }))
// The real rules, counted: the card asks for its model once each time it is drawn.
jest.mock('../model/operatorCardModel', () => {
  const actual = jest.requireActual('../model/operatorCardModel')
  return { ...actual, getOperatorCardModel: jest.fn(actual.getOperatorCardModel) }
})

const timesDrawn = () => jest.mocked(getOperatorCardModel).mock.calls.length
/** What is drawn on the card is read out as one label, so its parts are hidden from screen readers. */
const HIDDEN = { includeHiddenElements: true }

// As the operators list sends it: a rate is a string or null.
const row = {
  id: 'op-1',
  title: 'مشغل حفار',
  operatorType: 'OPERATOR',
  experienceYears: 8,
  equipmentTypes: ['EXCAVATOR', 'CRANE'],
  certifications: ['CERT_A'],
  dailyRate: '28.00',
  hourlyRate: '5.00',
  currency: 'OMR',
  whatsappEnabled: true,
  isOnline: true,
  isAvailableForWork: true,
  averageRating: 4.9,
  reviewCount: 32,
  governorateRef: { nameAr: 'مسقط' },
  wilayaRef: { nameAr: 'مطرح' },
  user: { id: 'owner-1', displayName: 'سالم البلوشي', avatarUrl: 'https://img.example.com/salem.png', isVerified: true },
}
const item = (changes: object = {}) => mapOperatorToCard({ ...row, ...changes })

let client: QueryClient
const card = (shown: UnifiedCardItem, props: Partial<React.ComponentProps<typeof OperatorCard>> = {}) => (
  <QueryClientProvider client={client}>
    <OperatorCard item={shown} onPress={() => undefined} {...props} />
  </QueryClientProvider>
)

async function show(shown: UnifiedCardItem, props?: Partial<React.ComponentProps<typeof OperatorCard>>) {
  const view = await render(card(shown, props))
  await act(async () => undefined)
  return view
}

const signInAs = (id: string) =>
  useAuthStore.setState({ user: { id } as ReturnType<typeof useAuthStore.getState>['user'], isLoggedIn: true })

const chips = () => screen.getByTestId('operator-chips', HIDDEN)

beforeEach(() => {
  jest.clearAllMocks()
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  jest.mocked(favoritesApi.ids).mockResolvedValue({ data: [] } as never)
  signInAs('viewer-1')
})
afterEach(() => client.clear())

describe('OperatorCard', () => {
  it('shows who they are, their rating and place, the daily wage, and what they do', async () => {
    await show(item())

    expect(screen.getByTestId('operator-name', HIDDEN)).toHaveTextContent('سالم البلوشي')
    expect(screen.getByTestId('operator-avatar-photo', HIDDEN).props.source.uri).toBe('https://img.example.com/salem.png')
    expect(screen.getByTestId('operator-verified', HIDDEN)).toBeTruthy()
    expect(screen.getByTestId('operator-rating', HIDDEN)).toHaveTextContent('4.9 (32)')
    expect(screen.getByTestId('operator-place', HIDDEN)).toHaveTextContent('مسقط، مطرح')
    expect(screen.getByTestId('operator-price', HIDDEN)).toHaveTextContent('28 ر.ع / يوم')
    expect(chips()).toHaveTextContent('متصل الآنمشغل معدات ثقيلة8 سنوات خبرةشهادة معتمدة')
  })

  it.each([
    ['their hourly wage when there is no daily one', { dailyRate: null }, '5 ر.ع / ساعة'],
    ['"ask for the wage" when there is none', { dailyRate: null, hourlyRate: null }, 'تواصل للسعر'],
  ])('shows %s', async (_case, changes, price) => {
    await show(item(changes))
    expect(screen.getByTestId('operator-price', HIDDEN)).toHaveTextContent(price)
    expect(screen.getByRole('button', { name: new RegExp(`، ${price}، `) })).toBeTruthy()
  })

  it('prefers the photo of the work profile to the one of the account', async () => {
    await show(item({ profileImageUrl: 'https://img.example.com/at-work.png' }))
    expect(screen.getByTestId('operator-avatar-photo', HIDDEN).props.source.uri).toBe('https://img.example.com/at-work.png')
  })

  it("says the ad's title when the owner sent no name, and a rating with no count alone", async () => {
    await show(item({ user: undefined, reviewCount: null }))
    expect(screen.getByTestId('operator-name', HIDDEN)).toHaveTextContent('مشغل حفار')
    expect(screen.getByTestId('operator-rating', HIDDEN)).toHaveTextContent(/^4\.9$/)
  })

  it('has no star before the first review, and no badge on an account that is not verified', async () => {
    await show(item({ averageRating: 0, reviewCount: 0, user: { ...row.user, isVerified: false } }))
    for (const part of ['operator-rating', 'operator-verified']) {
      expect(screen.queryByTestId(part, HIDDEN)).toBeNull()
    }
    expect(screen.queryByText('·', HIDDEN)).toBeNull()
  })

  it('fills the chips with the equipment they drive when they have no certificate', async () => {
    await show(item({ certifications: [], isOnline: false }))
    expect(chips()).toHaveTextContent('مشغل معدات ثقيلة8 سنوات خبرةحفار')
  })

  it('says a machine once when the profile holds it by its code and by its old name', async () => {
    await show(item({ certifications: [], experienceYears: 0, isOnline: false, equipmentTypes: ['EXCAVATOR', 'حفار', 'CRANE'] }))
    expect(chips()).toHaveTextContent('مشغل معدات ثقيلةحفاررافعة')
  })

  it('marks only an operator who stopped taking work, first and for a screen reader too', async () => {
    const view = await show(item({ isAvailableForWork: false, isOnline: false }))
    expect(chips()).toHaveTextContent(/^غير متاح حالياً/)
    expect(screen.getByRole('button', { name: /غير متاح حالياً$/ })).toBeTruthy()

    for (const isAvailableForWork of [true, undefined]) {
      await view.rerender(card(item({ isAvailableForWork })))
      expect(chips()).not.toHaveTextContent(/متاح/)
    }
  })

  it('is one button for a screen reader, with the contact buttons and the heart beside it', async () => {
    await show(item())
    expect(screen.getAllByRole('button').map((button) => button.props.accessibilityLabel)).toEqual([
      'سالم البلوشي، 28 ر.ع / يوم، مسقط، مطرح',
      'اتصال بالمشغل',
      'تواصل عبر واتساب',
      'إضافة إلى المفضلة',
    ])
  })

  it('opens the operator from the card, and its own buttons do not', async () => {
    const onPress = jest.fn()
    jest.mocked(contactApi.getContact).mockResolvedValue({ data: { phone: null, whatsappNumber: null } } as never)
    await show(item(), { onPress })

    await fireEvent.press(screen.getByTestId('operator-call'))
    expect(contactApi.getContact).toHaveBeenCalledWith('OPERATOR_LISTING', 'op-1')
    expect(onPress).not.toHaveBeenCalled()

    await fireEvent.press(screen.getByTestId('operator-card-open'))
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('opens WhatsApp with their number, or a chat when they have no WhatsApp', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined)
    jest.mocked(contactApi.getContact).mockResolvedValue({ data: { phone: null, whatsappNumber: '+96800000000' } } as never)
    jest.mocked(chatApi.createRoom).mockResolvedValue({ data: null } as never)
    const view = await show(item())
    await fireEvent.press(screen.getByRole('button', { name: 'تواصل عبر واتساب' }))
    expect(openURL).toHaveBeenCalledWith(expect.stringMatching(/^whatsapp:/))

    await view.rerender(card(item({ id: 'op-2', whatsappEnabled: false })))
    expect(screen.queryByRole('button', { name: 'تواصل عبر واتساب' })).toBeNull()
    await fireEvent.press(screen.getByRole('button', { name: 'محادثة المشغل' }))
    expect(chatApi.createRoom).toHaveBeenCalledWith({ entityType: 'OPERATOR_LISTING', entityId: 'op-2' })
    expect(contactApi.getContact).toHaveBeenCalledTimes(1)
  })

  it('tells the home feed about a press on any of its buttons, and taps the phone when it is saved', async () => {
    const onPressIn = jest.fn()
    jest.mocked(favoritesApi.add).mockResolvedValue({ data: { favorited: true } } as never)
    await render(
      <CardMotionListProvider value={{ reduceMotion: false }}>
        <CardPressFeedbackProvider value={{ onPressIn }}>{card(item())}</CardPressFeedbackProvider>
      </CardMotionListProvider>,
    )
    const buttons = screen.getAllByRole('button')
    for (const button of buttons) await fireEvent(button, 'pressIn')
    expect(onPressIn).toHaveBeenCalledTimes(buttons.length)

    await fireEvent.press(screen.getByTestId('card-favorite'))
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1)
  })

  it('asks a guest to sign in and brings them back to this operator', async () => {
    useAuthStore.setState({ user: null, isLoggedIn: false })
    await show(item())

    await fireEvent.press(screen.getByTestId('operator-call'))

    expect(mockRouter.push).toHaveBeenCalledTimes(1)
    expect(mockRouter.push).toHaveBeenCalledWith(loginRoute('/equipment/operators/op-1'))
    expect(contactApi.getContact).not.toHaveBeenCalled()
  })

  it.each([
    ['the viewer’s own card', 'owner-1', undefined],
    ['my listings', 'viewer-1', <Text key="edit">تعديل</Text>],
  ])('has no heart and no contact buttons on %s', async (_case, viewer, ownerActions) => {
    signInAs(viewer)
    await show(item(), { ownerActions })
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.queryByText('تعديل') !== null).toBe(ownerActions !== undefined)
  })

  it('stays as it is when its list draws again with the same operator', async () => {
    const shown = item()
    const onPress = () => undefined
    const view = await show(shown, { onPress })
    await view.rerender(card(shown, { onPress }))
    expect(timesDrawn()).toBe(1)
  })

  it('draws the heart alone when it is pressed', async () => {
    jest.mocked(favoritesApi.add).mockResolvedValue({ data: { favorited: true } } as never)
    await show(item())
    jest.mocked(favoritesApi.ids).mockResolvedValue({ data: ['OPERATOR_LISTING:op-1'] } as never)
    const drawn = timesDrawn()

    await fireEvent.press(screen.getByTestId('card-favorite'))

    await waitFor(() => expect(screen.getByRole('button', { name: 'إزالة من المفضلة' })).toBeTruthy())
    expect(timesDrawn()).toBe(drawn)
  })

  it('keeps the chips line as tall as its text on a phone with a large font', async () => {
    const dimensions = jest.spyOn(jest.requireActual('react-native').Dimensions, 'get')
    dimensions.mockReturnValue({ width: 430, height: 900, scale: 3, fontScale: 2 })
    await show(item())
    // 16 of text, grown to the card's own limit of 1.3, and 6 of padding and edge.
    expect(chips()).toHaveStyle({ height: 16 * 1.3 + 6 })
    dimensions.mockRestore()
  })

  it('has the same box as its loading shape, so the list does not jump', async () => {
    const real = (await show(item())).getByTestId('operator-card').props.style
    await render(<OperatorCardSkeleton />)
    expect(screen.getByTestId('operator-card-skeleton').props.style).toEqual(real)
  })
})
