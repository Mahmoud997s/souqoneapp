/** The account's on and off choices. */
export type AccountSwitch =
  | 'showPhoneOnProfile'
  | 'showWhatsappOnProfile'
  | 'pushMessagesEnabled'
  | 'pushListingsEnabled'

let count = 0
const latest: Partial<Record<AccountSwitch, { at: number; value: boolean }>> = {}

export function recordPress(field: AccountSwitch, value: boolean): void {
  count += 1
  latest[field] = { at: count, value }
}

/**
 * Call before asking the server about the account. The function it returns lays the switches pressed
 * since then over the answer, which may have been written before the server saved them.
 */
export function keepingPresses(): <T extends object>(answer: T) => T {
  const asked = count
  return (answer) => {
    const newer = Object.entries(latest)
      .filter(([, press]) => press.at > asked)
      .map(([field, press]) => [field, press.value])
    return { ...answer, ...Object.fromEntries(newer) }
  }
}
