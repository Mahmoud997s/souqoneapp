import { createContext, useContext, useState } from 'react'
import { create, type StoreApi, type UseBoundStore } from 'zustand'
import type { FormValues } from './types'

export type FieldErrors = Record<string, string | undefined>

/** How the form engine reads and writes a section's draft. */
export interface FormBinding {
  /** Renders again only when what is selected changes. */
  useValue: <T>(select: (values: FormValues) => T) => T
  getValues: () => FormValues
  set: (patch: FormValues) => void
  /** The ad is already published and is being changed. */
  isEdit?: boolean
}

interface ErrorsState {
  errors: FieldErrors
  /** Counts the times a check's errors were shown, so that the form goes to them each time. */
  shown: number
  show: (errors: FieldErrors) => void
  clear: (names: readonly string[]) => void
}

export type ErrorsStore = UseBoundStore<StoreApi<ErrorsState>>

function createErrorsStore(): ErrorsStore {
  return create<ErrorsState>()((set) => ({
    errors: {},
    shown: 0,
    show: (errors) => set((state) => ({ errors, shown: state.shown + 1 })),
    clear: (names) =>
      set((state) => {
        if (!names.some((name) => state.errors[name])) return state
        const errors = { ...state.errors }
        for (const name of names) delete errors[name]
        return { errors }
      }),
  }))
}

interface Form {
  binding: FormBinding
  errors: ErrorsStore
}

const FormContext = createContext<Form | null>(null)

/** The errors of one open form; they end with the page. */
export function useErrorsStore(): ErrorsStore {
  return useState(createErrorsStore)[0]
}

export function FormProvider({ binding, errors, children }: Form & { children: React.ReactNode }) {
  return <FormContext.Provider value={{ binding, errors }}>{children}</FormContext.Provider>
}

export function useForm(): Form {
  const form = useContext(FormContext)
  if (!form) throw new Error('A form field needs a FormProvider')
  return form
}

export function useFormValue<T>(name: string): T {
  return useForm().binding.useValue((values) => (values as Record<string, unknown>)[name] as T)
}

export function useFieldError(names: readonly string[]): string | undefined {
  return useForm().errors((state) => names.map((name) => state.errors[name]).find(Boolean))
}

/** Writes values and takes their errors away. */
export function useSetValues(): (patch: FormValues) => void {
  const { binding, errors } = useForm()
  return (patch) => {
    binding.set(patch)
    errors.getState().clear(Object.keys(patch))
  }
}
