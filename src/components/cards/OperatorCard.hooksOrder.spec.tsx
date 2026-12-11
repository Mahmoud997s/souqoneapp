import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { OperatorCard } from './OperatorCard'
import { mapOperatorToCard } from '../../utils/mappers'

jest.mock('../../api/contact', () => ({
  contactApi: { getContact: jest.fn() },
}))

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  router: { push: jest.fn() },
}))

const item = mapOperatorToCard({ id: 'op-1', title: 'مشغل حفار', user: { displayName: 'أحمد المشغل' } })

const tree = (client: QueryClient, value: unknown) => (
  <QueryClientProvider client={client}>
    <OperatorCard item={value as never} onPress={jest.fn()} />
  </QueryClientProvider>
)

describe('OperatorCard hooks order', () => {
  let client: QueryClient

  beforeEach(() => {
    client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  })

  it('survives item going from present to missing and back on the same instance', async () => {
    const { rerender } = await render(tree(client, item))
    expect(screen.getByText('أحمد المشغل')).toBeTruthy()

    await rerender(tree(client, undefined))
    expect(screen.queryByText('أحمد المشغل')).toBeNull()

    await rerender(tree(client, item))
    expect(screen.getByText('أحمد المشغل')).toBeTruthy()
  })

  it('survives item going from missing to present', async () => {
    const { rerender } = await render(tree(client, undefined))
    expect(screen.queryByText('أحمد المشغل')).toBeNull()

    await rerender(tree(client, item))
    expect(screen.getByText('أحمد المشغل')).toBeTruthy()
  })

  it('renders nothing when item is missing', async () => {
    const { toJSON } = await render(tree(client, undefined))
    expect(toJSON()).toBeNull()
  })
})
