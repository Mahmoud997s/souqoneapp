import { useSyncExternalStore, type ComponentType } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'
import type { GlassContainerProps, GlassEffectStyleConfig, GlassViewProps } from 'expo-glass-effect'

export type { GlassEffectStyleConfig }

/**
 * glassCapability
 * The capability detection and reactive hook for liquid glass support.
 * The ONLY place where `expo-glass-effect` is loaded.
 *
 * The package is native. An OTA update can reach a binary that was built before the package
 * was added, so it is NEVER imported at top level: it is required lazily, once, inside try/catch.
 * Any failure (module missing, API missing, API throwing) falls back to the blur surface.
 */

type GlassEffectModule = typeof import('expo-glass-effect')

export type LiquidGlassSupport = {
  kind: 'liquid'
  GlassView: ComponentType<GlassViewProps>
  /**
   * The native glass container (UIGlassContainerEffect): glass views inside it are
   * drawn together in one pass instead of one by one.
   */
  GlassContainer?: ComponentType<GlassContainerProps>
}

export type BlurGlassSupport = { kind: 'blur' }

export type GlassSupport = LiquidGlassSupport | BlurGlassSupport

const BLUR_SUPPORT: BlurGlassSupport = { kind: 'blur' }

let cachedNativeSupport: GlassSupport | null = null
let cachedReduceTransparency: boolean | null = null

function loadGlassModule(): GlassEffectModule | null {
  try {
    return require('expo-glass-effect') as GlassEffectModule
  } catch {
    // Native module not compiled into this binary: blur fallback is the intended behavior.
    return null
  }
}

function areGlassApisAvailable(glassModule: GlassEffectModule): boolean {
  try {
    return glassModule.isLiquidGlassAvailable() && glassModule.isGlassEffectAPIAvailable()
  } catch {
    // `requireNativeModule('ExpoGlassEffect')` throws when the native side is missing.
    return false
  }
}

function detectNativeGlassSupport(): GlassSupport {
  if (Platform.OS !== 'ios') {
    return BLUR_SUPPORT
  }
  const glassModule = loadGlassModule()
  if (!glassModule || !areGlassApisAvailable(glassModule)) {
    return BLUR_SUPPORT
  }
  return {
    kind: 'liquid',
    GlassView: glassModule.GlassView,
    GlassContainer: glassModule.GlassContainer,
  }
}

/**
 * Native capability of the compiled app, computed once and cached for the app lifetime.
 * Android never loads the package.
 */
export function resolveNativeGlassSupport(): GlassSupport {
  if (!cachedNativeSupport) {
    cachedNativeSupport = detectNativeGlassSupport()
  }
  return cachedNativeSupport
}

/**
 * Final surface decision: liquid only when the native capability is liquid
 * AND the user has not enabled "Reduce Transparency".
 */
export function getGlassSupport(reduceTransparencyEnabled: boolean): GlassSupport {
  if (reduceTransparencyEnabled) {
    return BLUR_SUPPORT
  }
  return resolveNativeGlassSupport()
}

/**
 * The Reduce Transparency setting, shared by every glass surface on screen: one
 * read and one listener for the whole app while any surface is mounted, instead
 * of one per card. A surface that mounts later reads the last known value.
 */
const reduceTransparencyListeners = new Set<() => void>()
let reduceTransparencySubscription: { remove(): void } | null = null

function setReduceTransparency(next: boolean): void {
  if (cachedReduceTransparency === next) return
  cachedReduceTransparency = next
  reduceTransparencyListeners.forEach((listener) => listener())
}

function subscribeReduceTransparency(listener: () => void): () => void {
  reduceTransparencyListeners.add(listener)
  if (reduceTransparencyListeners.size === 1) {
    reduceTransparencySubscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduceTransparency)
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then(setReduceTransparency)
      // Setting unreadable: keep blur (safe default).
      .catch(() => setReduceTransparency(true))
  }
  return () => {
    reduceTransparencyListeners.delete(listener)
    if (reduceTransparencyListeners.size === 0) {
      reduceTransparencySubscription?.remove()
      reduceTransparencySubscription = null
    }
  }
}

const subscribeNothing = (): (() => void) => () => {}

/** Blur until the setting has been read once. */
function readReduceTransparency(): boolean {
  return cachedReduceTransparency ?? true
}

/**
 * Reactive glass decision for components.
 * Starts from the last known Reduce Transparency setting (blur only on very first read
 * if setting has not yet resolved, then liquid on subsequent mounts if disabled),
 * then follows the setting live. Listens only when the binary supports liquid glass,
 * through the one shared listener above.
 */
export function useGlassSupport(enabled: boolean = true): GlassSupport {
  const isLiquidCapable = enabled && resolveNativeGlassSupport().kind === 'liquid'
  const reduceTransparency = useSyncExternalStore(
    isLiquidCapable ? subscribeReduceTransparency : subscribeNothing,
    readReduceTransparency,
  )

  if (!enabled) {
    return BLUR_SUPPORT
  }

  return getGlassSupport(reduceTransparency)
}

/** Tests only: forget the shared setting and its listener. */
export function resetGlassSupportForTests(): void {
  reduceTransparencySubscription?.remove()
  reduceTransparencySubscription = null
  reduceTransparencyListeners.clear()
  cachedReduceTransparency = null
  cachedNativeSupport = null
}
