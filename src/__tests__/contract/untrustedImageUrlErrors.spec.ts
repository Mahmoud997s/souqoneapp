/**
 * The server stores only our own uploaded image URLs (isTrustedImageUrl on souqOneOm). When it
 * refuses one, it answers 400 with fieldErrors [{ field, code: 'INVALID_FORMAT' }] on `images`
 * (or `profileImageUrl` for operators). Every wizard must put that error on its photos step,
 * so the person sees which field failed instead of a generic toast.
 */
import { mapBusBackendErrors } from '../../features/listing-form/sections/buses/backendErrors'
import { mapCarBackendErrors } from '../../features/listing-form/sections/cars/backendErrors'
import { mapEquipmentBackendErrors } from '../../features/listing-form/sections/equipment/backendErrors'
import { mapServiceBackendErrors } from '../../features/listing-form/sections/services/backendErrors'
import { mapOperatorBackendErrors } from '../../features/listing-form/sections/operators/backendErrors'
import { mapPartBackendErrors } from '../../features/listing-form/sections/parts/backendErrors'

const UNTRUSTED_MESSAGE = 'الرابط غير مدعوم أو غير موثوق'

function serverRefusal(field: string) {
  return {
    response: {
      status: 400,
      data: { statusCode: 400, message: UNTRUSTED_MESSAGE, fieldErrors: [{ field, code: 'INVALID_FORMAT' }] },
    },
  }
}

type WizardErrorMapper = (errorResponse: unknown) => { fieldErrors: Record<string, string>; firstInvalidStep: number | null }

const wizards: Array<[string, WizardErrorMapper]> = [
  ['cars', mapCarBackendErrors],
  ['buses', mapBusBackendErrors],
  ['equipment', mapEquipmentBackendErrors],
  ['parts', mapPartBackendErrors],
  ['services', mapServiceBackendErrors],
]

describe('untrusted image URL refusal from the server', () => {
  it.each(wizards)('%s wizard shows it on the photos step', (_section, map) => {
    const result = map(serverRefusal('images'))
    expect(result.fieldErrors.images).toEqual(expect.any(String))
    expect(result.fieldErrors.images.length).toBeGreaterThan(0)
    expect(result.firstInvalidStep).toBe(2)
  })

  it('operator wizard shows it on the profile photo', () => {
    const result = mapOperatorBackendErrors(serverRefusal('profileImageUrl'))
    expect(result.fieldErrors.profileImageUrl).toEqual(expect.any(String))
    expect(result.firstInvalidStep).toBe(1)
  })
})
