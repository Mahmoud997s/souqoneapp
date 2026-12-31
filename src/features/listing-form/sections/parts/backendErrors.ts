import { createBackendErrorMapper } from '../../save/backendErrors'
import { PART_FIELD_ARABIC_FALLBACKS, PART_FIELD_STEP_MAP } from './definition'

/** A server's 400 answer, under the part's fields. */
export const mapPartBackendErrors = createBackendErrorMapper({
  steps: PART_FIELD_STEP_MAP,
  fallbacks: PART_FIELD_ARABIC_FALLBACKS,
  patterns: [
    [/فئة القطعة/, 'partCategory'],
    [/حالة القطعة/, 'condition'],
    [/أصلي/, 'isOriginal'],
    [/الضمان/, 'warrantyDuration'],
    [/سنة النهاية/, 'yearTo'],
    [/سنة البداية/, 'yearFrom'],
  ],
})
