import { CONTENT_BLOCKED_FIELD_MESSAGE_AR } from '../../../../utils/termsAndContentErrors'
import { CAR_FIELD_ARABIC_FALLBACKS, CAR_FIELD_STEP_MAP } from './definition'

export interface MappedCarBackendErrors {
  fieldErrors: Record<string, string>
  firstInvalidStep: number | null
}

const LOWERCASE_CAR_FIELD_LOOKUP: Record<string, string> = Object.keys(CAR_FIELD_STEP_MAP).reduce(
  (acc, key) => {
    acc[key.toLowerCase()] = key
    return acc
  },
  {} as Record<string, string>
)

const ARABIC_CAR_MESSAGE_FIELD_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/نوع الإعلان|نوع الإدراج/, 'dealType'],
  [/العنوان/, 'title'],
  [/الوصف/, 'description'],
  [/صورة|الصور/, 'images'],
  [/الماركة|ماركة السيارة/, 'brandId'],
  [/الموديل|موديل السيارة/, 'carModelId'],
  [/الفئة|فئة السيارة/, 'carTrimId'],
  [/سنة الصنع|سنة/, 'year'],
  [/حالة السيارة|الحالة/, 'condition'],
  [/الممشى|كيلومتر/, 'mileage'],
  [/نوع الوقود|الوقود/, 'fuelType'],
  [/ناقل الحركة|القير/, 'transmission'],
  [/الهيكل|شكل السيارة/, 'bodyType'],
  [/اللون الخارجي|اللون/, 'exteriorColor'],
  [/المحرك|سعة المحرك/, 'engineSize'],
  [/نظام الدفع|الدفع/, 'driveType'],
  [/السعر الإجمالي|سعر البيع|السعر/, 'price'],
  [/الأجر اليومي|السعر اليومي/, 'dailyPrice'],
  [/الأجر الشهري|السعر الشهري/, 'monthlyPrice'],
  [/التأمين|مبلغ التأمين/, 'depositAmount'],
  [/المحافظة/, 'governorateId'],
  [/الولاية/, 'wilayaId'],
]

type Body = Record<string, unknown>

const isObject = (value: unknown): value is Body => typeof value === 'object' && value !== null

const hasText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0

/** The form field a name from the server means, whatever its letter case. */
const formField = (name: string): string | undefined =>
  CAR_FIELD_STEP_MAP[name] !== undefined ? name : LOWERCASE_CAR_FIELD_LOOKUP[name.toLowerCase()]

const fallbackFor = (field: string): string => CAR_FIELD_ARABIC_FALLBACKS[field] ?? 'قيمة غير صالحة'

/** An Axios error carries the body in response.data; a body can also be passed as it is. */
function responseBody(error: Body): Body {
  const data = isObject(error.response) ? error.response.data : undefined
  return isObject(data) ? data : error
}

/** `fieldErrors` as the server sends it: a list of entries, or an object keyed by field. */
function structuredErrors(fieldErrors: unknown): [name: string, message: string | undefined][] {
  if (Array.isArray(fieldErrors)) {
    return fieldErrors.filter(isObject).flatMap((entry) => {
      if (typeof entry.field !== 'string') return []
      const ownMessage = hasText(entry.message) ? entry.message : undefined
      const message = entry.code === 'CONTENT_BLOCKED' ? CONTENT_BLOCKED_FIELD_MESSAGE_AR : ownMessage
      return [[entry.field, message]]
    })
  }
  if (!isObject(fieldErrors)) return []
  return Object.entries(fieldErrors).map(([name, message]) => [name, hasText(message) ? message : undefined])
}

function plainMessages(message: unknown): string[] {
  const list = Array.isArray(message) ? message : [message]
  return list.filter((item): item is string => typeof item === 'string')
}

/** Puts a message that names no field in a structured way under the field it speaks of. */
function addPlainMessage(fieldErrors: Record<string, string>, message: string): void {
  // "fieldName must be ..." or "fieldName should not be empty"
  const named = message.match(/^([a-zA-Z0-9_]+)\s+/)
  const field = named ? formField(named[1]) : undefined
  if (field && !fieldErrors[field]) {
    fieldErrors[field] = fallbackFor(field)
    return
  }
  const match = ARABIC_CAR_MESSAGE_FIELD_PATTERNS.find(([pattern]) => pattern.test(message))
  if (match && !fieldErrors[match[1]]) fieldErrors[match[1]] = message
}

function earliestStep(fields: string[]): number | null {
  const steps = fields.map((field) => CAR_FIELD_STEP_MAP[field]).filter((step) => step !== undefined)
  return steps.length > 0 ? Math.min(...steps) : null
}

/**
 * Pure helper that extracts structured field errors from a NestJS 400 response
 * (conforming to PR #163 allowlist and standard ValidationPipe arrays) and
 * determines the earliest wizard step that requires user correction.
 */
export function mapCarBackendErrors(errorResponse: unknown): MappedCarBackendErrors {
  const fieldErrors: Record<string, string> = {}
  if (!isObject(errorResponse)) return { fieldErrors, firstInvalidStep: null }

  const body = responseBody(errorResponse)
  for (const [name, message] of structuredErrors(body.fieldErrors)) {
    const field = formField(name)
    if (field && !fieldErrors[field]) fieldErrors[field] = message ?? fallbackFor(field)
  }
  plainMessages(body.message).forEach((message) => addPlainMessage(fieldErrors, message))

  return { fieldErrors, firstInvalidStep: earliestStep(Object.keys(fieldErrors)) }
}
