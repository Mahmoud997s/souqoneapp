/**
 * Pure authentication route builders and centralized typed Href helper (D-419 Addendums A1d & A3).
 * Keeps route formatting defined once across login, register, forgot, reset, and verify screens,
 * and avoids untyped route casts across auth screens.
 */

import type { Href } from 'expo-router'
import { resolveRedirect } from '../../utils/listing-detail/safeRedirect'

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

export function buildResetPasswordRoute(email: string): {
  pathname: '/(auth)/reset-password'
  params: { email: string }
} {
  return {
    pathname: AUTH_RESET_PASSWORD_PATH,
    params: { email },
  }
}

export function resolvePostAuthTarget(redirect?: string): string {
  return resolveRedirect(redirect)
}

function parseQueryParams(queryString: string | undefined): Record<string, string> {
  if (!queryString) return {}
  const params: Record<string, string> = {}
  for (const part of queryString.split('&')) {
    if (!part) continue
    const eqIdx = part.indexOf('=')
    const rawKey = eqIdx >= 0 ? part.slice(0, eqIdx) : part
    const rawVal = eqIdx >= 0 ? part.slice(eqIdx + 1) : ''
    try {
      params[decodeURIComponent(rawKey)] = decodeURIComponent(rawVal)
    } catch {
      params[rawKey] = rawVal
    }
  }
  return params
}

/**
 * Single documented conversion boundary for dynamic expo-router paths constructed
 * from validated redirect strings or encoded query parameters (replaces scattered untyped casts).
 */
export function toExpoHref(route: string): Href {
  const [rawPath, queryString] = route.split('?')
  const path = rawPath.replace(/\/+$/, '') || '/'
  const params = parseQueryParams(queryString)

  if (path === '/') return '/'
  if (path === '/(tabs)') return '/(tabs)'
  if (path === '/(auth)/register') return queryString ? `/(auth)/register?${queryString}` : '/(auth)/register'
  if (path === '/(auth)/verify-email') return queryString ? `/(auth)/verify-email?${queryString}` : '/(auth)/verify-email'
  if (path === '/(auth)/login') return queryString ? `/(auth)/login?${queryString}` : '/(auth)/login'
  if (path === '/(modals)/post-category') return '/(modals)/post-category'
  if (path === '/cars' || path === '/cars/browse') return queryString ? { pathname: path, params } : path
  if (path === '/buses' || path === '/buses/browse') return queryString ? { pathname: path, params } : path
  if (path === '/equipment' || path === '/equipment/browse') return queryString ? { pathname: path, params } : path
  if (path === '/parts' || path === '/parts/browse') return queryString ? { pathname: path, params } : path
  if (path === '/services' || path === '/services/browse') return queryString ? { pathname: path, params } : path

  const chatMatch = /^\/chat\/([^/]+)$/.exec(path)
  if (chatMatch) return queryString ? { pathname: '/chat/[id]', params: { ...params, id: chatMatch[1] } } : `/chat/${chatMatch[1]}`

  const reviewsMatch = /^\/reviews\/([^/]+)$/.exec(path)
  if (reviewsMatch) return queryString ? `/reviews/${reviewsMatch[1]}?${queryString}` : `/reviews/${reviewsMatch[1]}`

  const profileMatch = /^\/profile\/([^/]+)$/.exec(path)
  if (profileMatch && profileMatch[1] !== 'notifications' && profileMatch[1] !== 'edit-profile') {
    return queryString ? { pathname: '/profile/[userId]', params: { ...params, userId: profileMatch[1] } } : `/profile/${profileMatch[1]}`
  }
  if (path === '/profile/notifications') return '/profile/notifications'
  if (path === '/profile/edit-profile') return '/profile/edit-profile'

  const carMatch = /^\/cars\/([^/]+)$/.exec(path)
  if (carMatch && carMatch[1] !== 'new' && carMatch[1] !== 'browse') {
    return queryString ? { pathname: '/cars/[id]', params: { ...params, id: carMatch[1] } } : `/cars/${carMatch[1]}`
  }
  const busMatch = /^\/buses\/([^/]+)$/.exec(path)
  if (busMatch && busMatch[1] !== 'new' && busMatch[1] !== 'browse') {
    return queryString ? { pathname: '/buses/[id]', params: { ...params, id: busMatch[1] } } : `/buses/${busMatch[1]}`
  }
  const eqMatch = /^\/equipment\/([^/]+)$/.exec(path)
  if (eqMatch && eqMatch[1] !== 'new' && eqMatch[1] !== 'browse') {
    return queryString ? { pathname: '/equipment/[id]', params: { ...params, id: eqMatch[1] } } : `/equipment/${eqMatch[1]}`
  }
  const opMatch = /^\/equipment\/operators\/([^/]+)$/.exec(path)
  if (opMatch && opMatch[1] !== 'new' && opMatch[1] !== 'browse') {
    return queryString ? { pathname: '/equipment/operators/[id]', params: { ...params, id: opMatch[1] } } : `/equipment/operators/${opMatch[1]}`
  }
  const partMatch = /^\/parts\/([^/]+)$/.exec(path)
  if (partMatch && partMatch[1] !== 'new' && partMatch[1] !== 'browse') {
    return queryString ? { pathname: '/parts/[id]', params: { ...params, id: partMatch[1] } } : `/parts/${partMatch[1]}`
  }
  const svcMatch = /^\/services\/([^/]+)$/.exec(path)
  if (svcMatch && svcMatch[1] !== 'new' && svcMatch[1] !== 'browse') {
    return queryString ? { pathname: '/services/[id]', params: { ...params, id: svcMatch[1] } } : `/services/${svcMatch[1]}`
  }
  const listingMatch = /^\/listings\/([^/]+)$/.exec(path)
  if (listingMatch) {
    return queryString ? { pathname: '/listings/[id]', params: { ...params, id: listingMatch[1] } } : `/listings/${listingMatch[1]}`
  }

  return '/(tabs)'
}
