/** The sign-in that is under way. While one is, the others wait. */
export type BusyWith = 'password' | 'google' | 'apple' | null

export interface AuthBusy {
  busy: BusyWith
  setBusy: (busy: BusyWith) => void
}
