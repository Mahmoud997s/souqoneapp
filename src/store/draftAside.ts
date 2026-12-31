import { useEffect } from 'react'

/**
 * An edit borrows its wizard's store. The half written new ad waits aside meanwhile: it is what
 * stays saved on the device, and it comes back when the edit ends.
 */
export interface DraftAside<Draft> {
  asideDraft: Draft | null
  /** Drops an edit in progress and brings the waiting draft back. Does nothing outside an edit. */
  endEdit: () => void
}

/** The `endEdit` of a wizard store. `closed` clears what only an edit sets. */
export function endEditAction<Draft extends object, State extends DraftAside<Draft>>(
  set: (partial: Partial<State>) => void,
  get: () => State,
  closed?: Partial<State>,
): () => void {
  return () => {
    const { asideDraft } = get()
    if (asideDraft) set({ ...asideDraft, ...closed, asideDraft: null } as Partial<State>)
  }
}

/** Ends an edit when its form screen goes away, however it was left. */
export function useEndEditOnLeave(store: { getState: () => { endEdit: () => void } }): void {
  useEffect(() => () => store.getState().endEdit(), [store])
}
