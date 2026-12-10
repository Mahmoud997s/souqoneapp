import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { ContactActions, type ContactAvailability } from './ContactActions'

const renderActions = (availability: ContactAvailability, variant: 'inline' | 'sticky' = 'inline') => (
  <ContactActions
    variant={variant}
    availability={availability}
    busyAction={null}
    onCall={jest.fn()}
    onWhatsApp={jest.fn()}
    onChat={jest.fn()}
  />
)

describe('ContactActions hooks order', () => {
  it('survives switching from visible to hidden and back on the same instance', async () => {
    const { rerender } = await render(renderActions({ mode: 'full' }))
    expect(screen.getByTestId('btn-contact-chat')).toBeTruthy()

    await rerender(renderActions({ mode: 'hidden' }))
    expect(screen.queryByTestId('btn-contact-chat')).toBeNull()

    await rerender(renderActions({ mode: 'chatOnly' }))
    expect(screen.getByTestId('btn-contact-chat')).toBeTruthy()
  })

  it('survives switching from hidden to visible on the sticky variant', async () => {
    const { rerender } = await render(renderActions({ mode: 'hidden' }, 'sticky'))
    expect(screen.queryByTestId('btn-contact-chat')).toBeNull()

    await rerender(renderActions({ mode: 'full' }, 'sticky'))
    expect(screen.getByTestId('btn-contact-chat')).toBeTruthy()
  })

  it('renders nothing while hidden', async () => {
    await render(renderActions({ mode: 'hidden' }))
    expect(screen.queryByTestId('btn-contact-chat')).toBeNull()
  })
})
