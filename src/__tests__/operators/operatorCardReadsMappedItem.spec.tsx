/**
 * The operator card shows what mapOperatorToCard put on the card item and never reads the
 * server row. Every list that shows it (equipment landing, operators browse, search, my
 * listings) passes a mapped item.
 */
import React from 'react'
import { render } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { OperatorCard } from '../../components/cards/OperatorCard'
import { mapOperatorToCard } from '../../utils/mappers'
import { useAuthStore } from '../../store/authStore'
import type { UnifiedCardItem } from '../../types/unified-card.types'

jest.mock('../../api/contact', () => ({ contactApi: { getContact: jest.fn() } }))
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))

// A row as the operators list endpoint returns it (Decimal rates come as strings or null).
const row = {
  id: 'op-7',
  title: 'مشغل حفار',
  operatorType: 'OPERATOR',
  experienceYears: 8,
  equipmentTypes: ['EXCAVATOR', 'CRANE', 'LOADER'],
  certifications: ['CERT_A', 'CERT_B'],
  dailyRate: '35.00',
  hourlyRate: '5.00',
  currency: 'OMR',
  isPriceNegotiable: false,
  whatsappEnabled: true,
  profileImageUrl: 'https://img/op-7.png',
  isOnline: true,
  governorateRef: { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
  wilayaRef: { id: 3, nameAr: 'السيب', nameEn: 'Seeb' },
  userId: 'owner-7',
  user: { id: 'owner-7', displayName: 'سالم', avatarUrl: 'https://img/salem.png', isVerified: true },
}

function renderCard(item: UnifiedCardItem) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <OperatorCard item={item} />
    </QueryClientProvider>
  )
}

function withoutRaw(item: UnifiedCardItem): UnifiedCardItem {
  const copy = { ...item }
  delete copy.raw
  return copy
}

describe('OperatorCard reads the mapped card item only', () => {
  beforeEach(() => {
    useAuthStore.setState({ isLoggedIn: false, user: null })
  })

  it.each([
    ['daily and hourly rates', row],
    ['hourly rate only', { ...row, dailyRate: null }],
    ['no rate', { ...row, dailyRate: null, hourlyRate: null }],
    ['no owner name, legacy WhatsApp number', { ...row, user: undefined, whatsappEnabled: false, whatsapp: '96890000000' }],
  ])('draws the same card with or without the server row: %s', async (_case, source) => {
    const mapped = mapOperatorToCard(source)
    const withRow = (await renderCard(mapped)).toJSON()
    const onlyMapped = (await renderCard(withoutRaw(mapped))).toJSON()
    expect(JSON.stringify(onlyMapped)).toBe(JSON.stringify(withRow))
  })

  it('labels an hourly-only rate per hour, not per day', async () => {
    const { getByText, queryByText } = await renderCard(mapOperatorToCard({ ...row, dailyRate: null }))
    expect(getByText(/\/ ساعة/)).toBeTruthy()
    expect(queryByText(/\/ يوم/)).toBeNull()
  })

  it('shows the owner name, the place and the operator details from the mapped item', async () => {
    const { getByText, getByTestId } = await renderCard(withoutRaw(mapOperatorToCard(row)))
    expect(getByText('سالم')).toBeTruthy()
    expect(getByText(/مسقط/)).toBeTruthy()
    expect(getByText(/8 سنوات خبرة/)).toBeTruthy()
    expect(getByText('2 شهادة')).toBeTruthy()
    expect(getByTestId('operator-stats-row')).toBeTruthy()
  })
})
