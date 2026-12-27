import { getApiErrorStatus } from './apiError'
import { fieldsOf } from './fields'

/** Why a request brought nothing: the phone has no way out, no answer came in time, too many requests, or the server's own fault. */
export type RequestErrorKind = 'offline' | 'timeout' | 'busy' | 'server'

export function requestErrorKind(error: unknown): RequestErrorKind {
  if (getApiErrorStatus(error) === 429) return 'busy'
  const { response, code, message } = fieldsOf(error)
  if (response) return 'server'
  if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') return 'timeout'
  return code === 'ERR_NETWORK' || message === 'Network Error' ? 'offline' : 'server'
}
