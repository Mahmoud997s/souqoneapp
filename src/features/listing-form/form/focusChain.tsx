import { createContext, useCallback, useContext, useRef, type ReactNode } from 'react'
import { Keyboard, type TextInput } from 'react-native'

type Input = React.ComponentRef<typeof TextInput>

interface Chain {
  /** The names of the written fields, in the order they stand. */
  order: readonly string[]
  inputs: Map<string, Input>
}

const ChainContext = createContext<Chain | null>(null)

/** Lets the keyboard of each written field lead to the one after it. */
export function FocusChain({ order, children }: { order: readonly string[]; children: ReactNode }) {
  const inputs = useRef(new Map<string, Input>())
  return <ChainContext.Provider value={{ order, inputs: inputs.current }}>{children}</ChainContext.Provider>
}

/** What a written field gives its input: nothing to lead to when it is the last one. */
export function useNextField(name: string) {
  const chain = useContext(ChainContext)
  const keep = useCallback(
    (input: Input | null) => {
      if (input) chain?.inputs.set(name, input)
      else chain?.inputs.delete(name)
    },
    [chain?.inputs, name],
  )
  const at = chain?.order.indexOf(name) ?? -1
  // A field the step does not list leads nowhere.
  const later = chain && at >= 0 ? chain.order.slice(at + 1) : []
  const goNext = () => {
    // A field inside a folded card is not on the page, so the one after it is taken.
    const next = later.find((other) => chain?.inputs.has(other))
    if (next) chain?.inputs.get(next)?.focus()
    else Keyboard.dismiss()
  }
  return { keep, goNext: later.length > 0 ? goNext : undefined }
}
