import React from 'react'
import { StyleSheet } from 'react-native'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { chatApi } from '../../../api/chat'
import { contactApi } from '../../../api/contact'
import { favoritesApi } from '../../../api/favorites'
import { loginRoute } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { mapOperatorToCard } from '../../../utils/mappers'
import { getOperatorCardModel } from '../model/operatorCardModel'
import { OperatorCard } from '../OperatorCard'
import { OperatorCardSkeleton } from '../OperatorCardSkeleton'
import type { CardOwner } from '../parts/OwnerCardFooter'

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

/** The words of the facts in order, without their icons. */
const facts = () =>
  within(screen.getByTestId('operator-facts', HIDDEN))
    .getAllByText(/[ء-ي]/, HIDDEN)
    .map((words) => words.props.children)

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
    expect(screen.getByTestId('operator-online', HIDDEN)).toBeTruthy()
    expect(facts()).toEqual(['مشغل معدات ثقيلة', '8 سنوات', 'معتمد'])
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

  it('has no star before the first review, no badge on an account that is not verified, and no dot on one that is offline', async () => {
    await show(item({ averageRating: 0, reviewCount: 0, isOnline: false, user: { ...row.user, isVerified: false } }))
    for (const part of ['operator-rating', 'operator-verified', 'operator-online']) {
      expect(screen.queryByTestId(part, HIDDEN)).toBeNull()
    }
    expect(screen.queryByText('·', HIDDEN)).toBeNull()
  })

  it('fills the facts with the equipment they drive when they have no certificate', async () => {
    await show(item({ certifications: [] }))
    expect(facts()).toEqual(['مشغل معدات ثقيلة', '8 سنوات', 'حفار'])
  })

  it('says a machine once when the profile holds it by its code and by its old name', async () => {
    await show(item({ certifications: [], experienceYears: 0, equipmentTypes: ['EXCAVATOR', 'حفار', 'CRANE'] }))
    expect(facts()).toEqual(['مشغل معدات ثقيلة', 'حفار', 'رافعة'])
  })

  it.each([
    [1, 'سنة خبرة'],
    [2, 'سنتين خبرة'],
    [10, '10 سنوات'],
    [11, '11 سنة'],
  ])('says %i years in words that fit the number', async (experienceYears, words) => {
    await show(item({ experienceYears }))
    expect(screen.getByText(words, HIDDEN)).toBeTruthy()
  })

  it('marks only an operator who stopped taking work, first and for a screen reader too', async () => {
    const view = await show(item({ isAvailableForWork: false }))
    expect(facts()).toEqual(['غير متاح حالياً', 'مشغل معدات ثقيلة'])
    expect(screen.getByRole('button', { name: /غير متاح حالياً$/ })).toBeTruthy()

    for (const isAvailableForWork of [true, undefined]) {
      await view.rerender(card(item({ isAvailableForWork })))
      expect(facts()).toEqual(['مشغل معدات ثقيلة', '8 سنوات', 'معتمد'])
    }
  })

  it('is one button for a screen reader, with the contact buttons and the heart beside it', async () => {
    await show(item())
    expect(screen.getAllByRole('button').map((button) => button.props.accessibilityLabel)).toEqual([
      'سالم البلوشي، 28 ر.ع / يوم، مسقط، مطرح، متصل الآن',
      'اتصال بالمشغل',
      'محادثة المشغل',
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

  it('opens a chat and never WhatsApp, even with an operator who has one', async () => {
    jest.mocked(chatApi.createRoom).mockResolvedValue({ data: null } as never)
    await show(item({ whatsappEnabled: true }))
    await fireEvent.press(screen.getByRole('button', { name: 'محادثة المشغل' }))
    expect(chatApi.createRoom).toHaveBeenCalledWith({ entityType: 'OPERATOR_LISTING', entityId: 'op-1' })
    expect(contactApi.getContact).not.toHaveBeenCalled()
  })

  it('taps the phone when it is saved, and not when it is let go', async () => {
    jest.mocked(favoritesApi.add).mockResolvedValue({ data: { favorited: true } } as never)
    await show(item())
    jest.mocked(favoritesApi.ids).mockResolvedValue({ data: ['OPERATOR_LISTING:op-1'] } as never)

    await fireEvent.press(screen.getByTestId('card-favorite'))
    await waitFor(() => expect(screen.getByRole('button', { name: 'إزالة من المفضلة' })).toBeTruthy())
    await fireEvent.press(screen.getByTestId('card-favorite'))

    expect(favoritesApi.add).toHaveBeenCalledTimes(2)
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

  it('has no heart and no contact buttons on the viewer’s own card, and still says the wage', async () => {
    signInAs('owner-1')
    await show(item())
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(within(screen.getByTestId('operator-last-row')).getByTestId('operator-price', HIDDEN)).toHaveTextContent('28 ر.ع / يوم')
  })

  it("shows its owner whether they take work and their buttons in the last row, and the wage beside the name", async () => {
    signInAs('owner-1')
    const owner: CardOwner = {
      state: { status: { label: 'غير متاح للعمل', tone: 'neutral' }, isFaded: false, canEdit: true, hiddenReason: null, menu: [] },
      isBusy: false,
      onEdit: jest.fn(),
      onMenu: jest.fn(),
    }
    await show(item({ isAvailableForWork: false }), { owner })

    const lastRow = within(screen.getByTestId('operator-last-row'))
    expect(lastRow.getByTestId('owner-status', HIDDEN)).toHaveTextContent('غير متاح للعمل')
    expect(lastRow.queryByTestId('operator-price', HIDDEN)).toBeNull()
    expect(screen.getAllByTestId('operator-price', HIDDEN)).toHaveLength(1)
    // The status says it, so the facts do not say it again.
    expect(facts()).toEqual(['مشغل معدات ثقيلة', '8 سنوات', 'معتمد'])
    await fireEvent.press(lastRow.getByTestId('owner-edit'))
    await fireEvent.press(lastRow.getByTestId('owner-menu'))
    expect(owner.onEdit).toHaveBeenCalledTimes(1)
    expect(owner.onMenu).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('operator-call')).toBeNull()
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

  it('narrows the contact buttons, down to their words, before it cuts the wage', async () => {
    await show(item({ dailyRate: null, hourlyRate: '1250.5' }))
    const priceSide = StyleSheet.flatten(screen.getByTestId('operator-price-side', HIDDEN).props.style)
    expect(priceSide).toMatchObject({ flexGrow: 1, flexShrink: 1 })
    expect(priceSide.flexBasis).toBeUndefined()
    for (const id of ['operator-call', 'operator-chat']) {
      const button = StyleSheet.flatten(screen.getByTestId(id).props.style)
      expect(button.flexShrink).toBeGreaterThan(100)
      // 48 for the longest word at the largest text, 13 for the icon and 6 between them.
      expect(button.minWidth).toBeGreaterThanOrEqual(67)
    }
  })

  it('has the same box as its loading shape, so the list does not jump', async () => {
    const real = (await show(item())).getByTestId('operator-card').props.style
    await render(<OperatorCardSkeleton />)
    expect(screen.getByTestId('operator-card-skeleton').props.style).toEqual(real)
  })
})
