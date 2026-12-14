/**
 * The FPS counter is for the owner's own testing. It shows only when the build
 * names the signed-in account in EXPO_PUBLIC_PERF_HUD_USERS (comma separated,
 * set from a GitHub repository variable, unset by default) AND the server put
 * this viewer on the new home. With the variable unset it is never mounted.
 */
export function parsePerfHudUsers(raw: string | undefined): readonly string[] {
  if (!raw) return []
  return raw
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id.length > 0)
}

// Read once: Expo inlines EXPO_PUBLIC_* at bundle time.
const PERF_HUD_USERS = parsePerfHudUsers(process.env.EXPO_PUBLIC_PERF_HUD_USERS)

export function canShowPerfHud(
  userId: string | null | undefined,
  homeFlagOn: boolean,
  users: readonly string[] = PERF_HUD_USERS,
): boolean {
  return homeFlagOn && Boolean(userId) && users.includes(userId as string)
}
