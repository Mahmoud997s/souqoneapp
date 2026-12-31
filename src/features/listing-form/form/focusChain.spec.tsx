import { useEffect } from 'react'
import { Keyboard } from 'react-native'
import { cleanup, render } from '@testing-library/react-native'
import { FocusChain, useNextField } from './focusChain'

type Next = ReturnType<typeof useNextField>['goNext']

const inputs = { make: { focus: jest.fn() }, year: { focus: jest.fn() } }
const leads = new Map<string, Next>()

function Field({ name }: { name: string }) {
  const { keep, goNext } = useNextField(name)
  leads.set(name, goNext)
  const input = inputs[name as keyof typeof inputs]
  useEffect(() => keep((input ?? null) as never), [keep, input])
  return null
}

/** Three fields in order, of which `trim` sits in a card that is folded away. */
const show = (names: string[]) =>
  render(
    <FocusChain order={['make', 'trim', 'year']}>
      {names.map((name) => (
        <Field key={name} name={name} />
      ))}
    </FocusChain>,
  )

beforeEach(() => {
  jest.clearAllMocks()
  leads.clear()
})

afterEach(async () => {
  await cleanup()
})

describe('the keyboard’s next key', () => {
  it('leads to the following field that is on the page', async () => {
    await show(['make', 'year'])

    leads.get('make')?.()

    expect(inputs.year.focus).toHaveBeenCalledTimes(1)
  })

  it('is not offered by the last field', async () => {
    await show(['make', 'year'])

    expect(leads.get('year')).toBeUndefined()
  })

  it('is not offered by a field the step does not list', async () => {
    await show(['make', 'notes'])

    expect(leads.get('notes')).toBeUndefined()
  })

  it('closes the keyboard when every later field is folded away', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss')
    await show(['make'])

    leads.get('make')?.()

    expect(dismiss).toHaveBeenCalledTimes(1)
  })
})
