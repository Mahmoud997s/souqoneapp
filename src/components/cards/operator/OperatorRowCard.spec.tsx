import React from 'react'
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native'
import { fireEvent, render, within } from '@testing-library/react-native'
import { OperatorCard } from '../OperatorCard'
import { OperatorRowCard } from './OperatorRowCard'
import { CardDesignProvider } from '../../../context/CardDesignContext'
import { mapOperatorToCard } from '../../../utils/mappers'
import { PRICE_ON_REQUEST } from '../../../utils/numberFormat'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { useAuthStore } from '../../../store/authStore'

const mockContact = { call: jest.fn(), whatsApp: jest.fn(), chat: jest.fn() }
const mockFav = { toggle: jest.fn(), isFavorite: false }

const mockUseListingContact = jest.fn((..._args: unknown[]) => mockContact)
jest.mock('../../../hooks/listing-detail/useListingContact', () => ({
  useListingContact: (...args: unknown[]) => mockUseListingContact(...args),
}))
jest.mock('../../../hooks/listing-detail/useFavoriteToggle', () => ({
  useFavoriteToggle: () => mockFav,
}))
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))

const base = {
  id: 'op-1',
  title: 'أحمد الحارثي',
  operatorType: 'OPERATOR',
  experienceYears: 6,
  equipmentTypes: ['EXCAVATOR'],
  certifications: ['CERT_1'],
  dailyRate: 40,
  currency: 'OMR',
  governorate: 'مسقط',
  isVerified: true,
  isOnline: true,
  whatsappEnabled: true,
  averageRating: 4.8,
  reviewCount: 12,
}

const item = (over: Record<string, unknown> = {}) => mapOperatorToCard({ ...base, ...over }) as UnifiedCardItem
const pressEvent = { stopPropagation: jest.fn() }

beforeEach(() => {
  jest.clearAllMocks()
  mockFav.isFavorite = false
  useAuthStore.setState({ user: { id: 'viewer-1' } as never })
})

describe('OperatorRowCard', () => {
  it('shows the name, rating, wilaya, daily price, online pill and mint pills', async () => {
    const r = await render(<OperatorRowCard item={item()} />)
    expect(r.getByText('أحمد الحارثي')).toBeTruthy()
    expect(r.getByTestId('operator-row-rating').props.children.join('')).toBe('4.8 (12)')
    expect(r.getByTestId('operator-row-wilaya').props.children).toBe('مسقط')
    expect(r.getByText(/\/ يوم/)).toBeTruthy()
    expect(r.getByTestId('operator-row-online')).toBeTruthy()
    expect(r.getByTestId('operator-row-pill-type')).toBeTruthy()
    expect(r.getByTestId('operator-row-pill-exp')).toBeTruthy()
    // The app's own label for a certificate stays (the preview said "رخصة معتمدة").
    expect(r.getByText('شهادة معتمدة')).toBeTruthy()
    expect(r.getByTestId('operator-row-verified')).toBeTruthy()
  })

  it.each([
    [true, 'operator-row-available', 'متاح للعمل الآن'],
    [false, 'operator-row-unavailable', 'غير متاح حالياً'],
  ])('shows the availability pill next to the online pill (available: %s)', async (isAvailableForWork, testID, label) => {
    const r = await render(<OperatorRowCard item={item({ isAvailableForWork })} />)
    const pills = r.getByTestId('operator-row-pills')
    expect(within(pills).getByTestId(testID)).toBeTruthy()
    expect(within(pills).getByText(label)).toBeTruthy()
    expect(within(pills).getByTestId('operator-row-online')).toBeTruthy()
  })

  it('shows no availability pill when the row did not carry the switch', async () => {
    const r = await render(<OperatorRowCard item={item()} />)
    expect(r.queryByTestId('operator-row-available')).toBeNull()
    expect(r.queryByTestId('operator-row-unavailable')).toBeNull()
  })

  it('shows the wilaya alone with no rating, grey "on request" with no rate, and no online pill when offline', async () => {
    const r = await render(
      <OperatorRowCard item={item({ averageRating: 0, reviewCount: 0, dailyRate: null, hourlyRate: null, isOnline: false })} />,
    )
    expect(r.queryByTestId('operator-row-rating')).toBeNull()
    expect(r.getByTestId('operator-row-wilaya')).toBeTruthy()
    expect(r.getByText(PRICE_ON_REQUEST)).toBeTruthy()
    expect(r.queryByTestId('operator-row-online')).toBeNull()
  })

  it('offers chat in place of WhatsApp when WhatsApp is off, and each button stops the card press', async () => {
    const onPress = jest.fn()
    const r = await render(<OperatorRowCard item={item({ whatsappEnabled: false })} onPress={onPress} />)
    expect(r.queryByTestId('operator-row-whatsapp')).toBeNull()
    await fireEvent.press(r.getByTestId('operator-row-chat'), pressEvent)
    await fireEvent.press(r.getByTestId('operator-row-call'), pressEvent)
    await fireEvent.press(r.getByTestId('operator-row-favorite'), pressEvent)
    expect(mockContact.chat).toHaveBeenCalledTimes(1)
    expect(mockContact.call).toHaveBeenCalledTimes(1)
    expect(mockFav.toggle).toHaveBeenCalledTimes(1)
    expect(pressEvent.stopPropagation).toHaveBeenCalledTimes(3)
    expect(onPress).not.toHaveBeenCalled()
    await fireEvent.press(r.getByTestId('operator-row-card'))
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('wires the real contact actions for this operator, with errors shown as toasts', async () => {
    const r = await render(<OperatorRowCard item={item()} />)
    expect(mockUseListingContact).toHaveBeenCalledWith(
      'OPERATOR_LISTING',
      'op-1',
      '/equipment/operators/op-1',
      'أحمد الحارثي',
      { toastErrors: true },
    )
    await fireEvent.press(r.getByTestId('operator-row-whatsapp'), pressEvent)
    expect(mockContact.whatsApp).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['the API marks it as the viewer\'s own', { isOwn: true }],
    ['the owner id is the viewer', { userId: 'viewer-1' }],
  ])('hides the heart and contact buttons on the viewer\'s own ad when %s', async (_label, over) => {
    const r = await render(<OperatorRowCard item={item(over)} />)
    expect(r.queryByTestId('operator-row-favorite')).toBeNull()
    expect(r.queryByTestId('operator-row-call')).toBeNull()
    expect(r.queryByTestId('operator-row-whatsapp')).toBeNull()
    expect(r.getByText('أحمد الحارثي')).toBeTruthy()
  })

  it('shows the first letter when there is no photo', async () => {
    const r = await render(<OperatorRowCard item={item()} />)
    expect(r.getByTestId('operator-row-avatar-initial')).toBeTruthy()
  })

  it('in owner mode hides the heart and contact buttons and shows the owner actions', async () => {
    const r = await render(<OperatorRowCard item={item()} ownerActions={<Text>إدارة</Text>} />)
    expect(r.queryByTestId('operator-row-favorite')).toBeNull()
    expect(r.queryByTestId('operator-row-call')).toBeNull()
    expect(r.getByTestId('operator-card-owner-actions')).toBeTruthy()
  })

  it('never aligns text right (RTL rule) and every sized text has an Almarai font', async () => {
    const r = await render(<OperatorRowCard item={item()} />)
    const texts: { props: { style?: unknown } }[] = []
    const walk = (n: unknown): void => {
      if (!n || typeof n !== 'object') return
      if (Array.isArray(n)) return n.forEach(walk)
      const node = n as { type?: string; props: { style?: unknown }; children?: unknown[] }
      if (node.type === 'Text') texts.push(node)
      node.children?.forEach(walk)
    }
    walk(r.toJSON())
    expect(texts.length).toBeGreaterThan(5)
    for (const node of texts) {
      const st: TextStyle = StyleSheet.flatten(node.props.style as StyleProp<TextStyle>) || {}
      expect(st.textAlign).not.toBe('right')
      // Icons draw as Text in their own font; every word text uses Almarai.
      if (st.fontSize && st.fontFamily !== 'ionicons') expect(String(st.fontFamily)).toMatch(/^Almarai_/)
    }
  })
})

describe('OperatorCard look switch', () => {
  it('draws the legacy card without a provider', async () => {
    const r = await render(<OperatorCard item={item()} />)
    expect(r.getByTestId('operator-card')).toBeTruthy()
    expect(r.queryByTestId('operator-row-card')).toBeNull()
  })

  it('draws the row card under the v2 look', async () => {
    const r = await render(
      <CardDesignProvider design="v2">
        <OperatorCard item={item()} />
      </CardDesignProvider>,
    )
    expect(r.getByTestId('operator-row-card')).toBeTruthy()
    expect(r.queryByTestId('operator-card')).toBeNull()
  })
})

describe('OperatorRowCard strip (the home slider "مشغلين معدات")', () => {
  it('puts the wage in the buttons row in the strip, and in the top row in the full-width row', async () => {
    const strip = await render(<OperatorRowCard item={item()} layout="strip" />)
    expect(within(strip.getByTestId('operator-row-actions')).getByTestId('operator-row-price')).toBeTruthy()
    expect(within(strip.getByTestId('operator-row-top')).queryByTestId('operator-row-price')).toBeNull()
    const row = await render(<OperatorRowCard item={item()} />)
    expect(within(row.getByTestId('operator-row-top')).getByTestId('operator-row-price')).toBeTruthy()
  })

  it('keeps the wage on your own card while the contact buttons go', async () => {
    useAuthStore.setState({ user: { id: 'viewer-1' } as never })
    const r = await render(<OperatorRowCard item={item({ isOwn: true })} layout="strip" />)
    expect(r.getByTestId('operator-row-price')).toBeTruthy()
    expect(r.queryByTestId('operator-row-call')).toBeNull()
    expect(r.queryByTestId('operator-row-whatsapp')).toBeNull()
  })
})


describe('OperatorRowCard passes the press on to the home card motion', () => {
  it('the card and its buttons report press in', async () => {
    const { CardPressFeedbackProvider } = require('../../ui/cardPressFeedback')
    const onPressIn = jest.fn()
    const r = await render(
      <CardPressFeedbackProvider value={{ onPressIn, onPressOut: jest.fn() }}>
        <OperatorRowCard item={item()} onPress={jest.fn()} />
      </CardPressFeedbackProvider>,
    )
    await fireEvent(r.getByTestId('operator-row-card'), 'pressIn')
    await fireEvent(r.getByTestId('operator-row-favorite'), 'pressIn')
    expect(onPressIn).toHaveBeenCalledTimes(2)
  })
})
