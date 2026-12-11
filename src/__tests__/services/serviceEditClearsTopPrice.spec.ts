import { buildServiceListingPayload } from '../../utils/services/serviceWizardSubmitHelpers'
import { ServiceFormData } from '../../store/serviceWizardStore'

/**
 * Editing a service and emptying the top price must clear it on the server.
 * The API takes `priceTo: null` as "no top price" (backend PR #215); leaving the key out
 * keeps the old top price, so the edit would look saved but the old range would stay.
 */
const form = (overrides: Partial<ServiceFormData>): ServiceFormData =>
  ({
    serviceType: 'MAINTENANCE',
    providerType: 'WORKSHOP',
    providerName: 'كراج',
    images: [],
    existingImages: [],
    title: 'صيانة',
    description: 'صيانة محركات',
    priceFrom: 20,
    priceTo: 150,
    currency: 'OMR',
    governorateId: 1,
    wilayaId: 101,
    workingDays: [],
    ...overrides,
  }) as ServiceFormData

describe('Service top price on create and edit', () => {
  it('edit: an emptied top price is sent as null, so the server clears it', () => {
    const payload = buildServiceListingPayload(form({ editMode: true, editListingId: 's1', priceTo: null }), [])
    expect(payload).toHaveProperty('priceTo', null)
  })

  it('edit: a top price that is set is sent as a number', () => {
    const payload = buildServiceListingPayload(form({ editMode: true, editListingId: 's1', priceTo: 90 }), [])
    expect(payload.priceTo).toBe(90)
  })

  it('create: no top price leaves the key out', () => {
    const payload = buildServiceListingPayload(form({ priceTo: null }), [])
    expect(payload).not.toHaveProperty('priceTo')
  })

  it('create: a top price that is set is sent as a number', () => {
    expect(buildServiceListingPayload(form({ priceTo: 150 }), []).priceTo).toBe(150)
  })
})
