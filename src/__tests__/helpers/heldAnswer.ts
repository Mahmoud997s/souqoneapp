/** A server's answer that comes only when the test says so, for a look at what stands on the screen before it. */
export function heldAnswer() {
  let give!: (answer: unknown) => void
  const answer = new Promise<unknown>((resolve) => {
    give = resolve
  })
  return { answer, give }
}
