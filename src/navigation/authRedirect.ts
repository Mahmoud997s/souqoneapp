/**
 * Pure authentication route builders and centralized typed Href helper (D-419 Addendums A1d & A3).
 * Keeps route formatting defined once across login, register, forgot, reset, and verify screens,
 * and avoids untyped route casts across auth screens.
 */

import type { Href } from 'expo-router'
import { isSafeInternalPath, resolveRedirect } from './safeRedirect'

const AUTH_VERIFY_EMAIL_PATH = '/(auth)/verify-email'
const AUTH_REGISTER_PATH = '/(auth)/register'
const AUTH_RESET_PASSWORD_PATH = '/(auth)/reset-password'

export function buildVerifyEmailRoute(email: string, redirect?: string): string {
  const emailParam = encodeURIComponent(email)
  const redirParam = redirect ? `&redirect=${encodeURIComponent(redirect)}` : ''
  return `${AUTH_VERIFY_EMAIL_PATH}?email=${emailParam}${redirParam}`
}

export function buildRegisterRoute(redirect?: string): string {
  return redirect ? `${AUTH_REGISTER_PATH}?redirect=${encodeURIComponent(redirect)}` : AUTH_REGISTER_PATH
}

export function buildForgotPasswordRoute(redirect?: string): {
  pathname: '/(auth)/forgot-password'
  params: { redirect?: string }
} {
  return { pathname: '/(auth)/forgot-password', params: redirect ? { redirect } : {} }
}

export function buildResetPasswordRoute(email: string, redirect?: string): {
  pathname: '/(auth)/reset-password'
  params: { email: string; redirect?: string }
} {
  return {
    pathname: AUTH_RESET_PASSWORD_PATH,
    params: redirect ? { email, redirect } : { email },
  }
}

export function resolvePostAuthTarget(redirect?: string): Extract<Href, string> {
  return resolveRedirect(redirect)
}

/**
 * Single documented conversion boundary for dynamic expo-router paths constructed
 * from validated redirect strings or encoded query parameters (replaces scattered untyped casts).
 */
export function toExpoHref(route: string): Href {
  return isSafeInternalPath(route, true) ? route : '/(tabs)'
}
