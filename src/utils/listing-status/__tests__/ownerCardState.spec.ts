import { myListing } from '../../../__tests__/helpers/myListings'
import type { MyListingItem } from '../../../types/my-listings.types'
import { ownerCardState } from '../ownerCardState'

const HOUR = 60 * 60 * 1000
const askedToDelete = (ago: number) => ({
  pendingDeletionRequest: { id: 'req-1', status: 'PENDING', createdAt: new Date(Date.now() - ago).toISOString() },
})
const rental = { dealType: 'RENTAL' }

/** Every row of the owner's table in the plan (5.9): the status, whether it can be edited, and the menu. */
const TABLE: [string, MyListingItem, string, boolean, string[]][] = [
  ['a car for sale', myListing('cars'), 'نشط', true, ['تعليم كمباع', 'أرشفة', 'حذف']],
  ['a bus for rent', myListing('buses', rental), 'نشط', true, ['تعليم كمؤجر', 'إيقاف مؤقت', 'حذف']],
  ['equipment for rent', myListing('equipment', rental), 'نشط', true, ['تعليم كمؤجر', 'إيقاف مؤقت', 'حذف']],
  ['a car for rent', myListing('cars', rental), 'نشط', true, ['إيقاف مؤقت', 'حذف']],
  ['a wanted car', myListing('cars', { dealType: 'WANTED' }), 'نشط', true, ['إيقاف البحث', 'حذف']],
  ['a wanted part', myListing('parts', { dealType: 'WANTED' }), 'نشط', true, ['إيقاف البحث', 'حذف']],
  ['a service', myListing('services'), 'نشط', true, ['أرشفة', 'حذف']],
  ['an archived part', myListing('parts', { status: 'ARCHIVED' }), 'مؤرشف', true, ['استعادة', 'حذف']],
  ['an archived service', myListing('services', { status: 'ARCHIVED' }), 'مؤرشف', true, ['إعادة نشر', 'حذف']],
  ['a rented bus', myListing('buses', { ...rental, status: 'RENTED' }), 'مؤجر', true, ['إعادة إتاحة للإيجار', 'حذف']],
  ['a draft car', myListing('cars', { status: 'DRAFT' }), 'مسودة', true, ['نشر', 'حذف']],
  ['a draft bus', myListing('buses', { status: 'DRAFT' }), 'مسودة', true, ['نشر', 'حذف']],
  ['a sold car', myListing('cars', { status: 'SOLD' }), 'مباع', false, ['حذف']],
  ['sold equipment', myListing('equipment', { status: 'SOLD' }), 'مباع', false, ['حذف']],
  ['a suspended part', myListing('parts', { status: 'SUSPENDED' }), 'موقوف', false, ['حذف']],
  ['a suspended service', myListing('services', { status: 'SUSPENDED' }), 'موقوف', false, ['حذف']],
  ['a car the admins hid', myListing('cars', { hiddenByModeration: true }), 'مخفي من الإدارة', true, ['تعليم كمباع', 'أرشفة', 'حذف']],
  ['an operator taking work', myListing('operators', { isAvailableForWork: true }), 'متاح للعمل الآن', true, ['غير متاح حالياً', 'طلب حذف']],
  ['an operator not taking work', myListing('operators', { isAvailableForWork: false }), 'غير متاح حالياً', true, ['متاح للعمل الآن', 'طلب حذف']],
  [
    'an operator who asked to be deleted today',
    myListing('operators', { isAvailableForWork: true, ...askedToDelete(23 * HOUR) }),
    'طلب حذف قيد المراجعة',
    true,
    ['غير متاح حالياً', 'إلغاء طلب الحذف'],
  ],
  [
    'an operator who asked more than a day ago',
    myListing('operators', { isAvailableForWork: true, ...askedToDelete(25 * HOUR) }),
    'طلب حذف قيد المراجعة',
    true,
    ['غير متاح حالياً'],
  ],
]

describe('ownerCardState', () => {
  it.each(TABLE)('%s', (_case, item, label, canEdit, menu) => {
    const state = ownerCardState(item, false)
    expect(state.status.label).toBe(label)
    expect(state.canEdit).toBe(canEdit)
    expect(state.menu.map((action) => action.label)).toEqual(menu)
  })

  it('paints only the delete red, and asks before everything but the availability switch', () => {
    const actions = TABLE.flatMap(([, item]) => ownerCardState(item, false).menu)
    expect(new Set(actions.filter(({ tone }) => tone === 'danger').map(({ id }) => id))).toEqual(new Set(['delete']))
    expect(new Set(actions.filter(({ requiresConfirm }) => !requiresConfirm).map(({ id }) => id))).toEqual(
      new Set(['toggleAvailability']),
    )
  })

  it.each([
    ['ACTIVE', 'live', false],
    ['DRAFT', 'neutral', false],
    ['SOLD', 'neutral', true],
    ['RENTED', 'neutral', true],
    ['ARCHIVED', 'neutral', true],
    ['SUSPENDED', 'warning', true],
  ])('a %s bus has a %s dot, faded: %s', (status, tone, isFaded) => {
    const state = ownerCardState(myListing('buses', { ...rental, status }), false)
    expect([state.status.tone, state.isFaded]).toEqual([tone, isFaded])
  })

  it('says why the admins hid a listing, before anything else about it', () => {
    const item = myListing('cars', { status: 'ARCHIVED', hiddenByModeration: true, moderationReason: 'صور مخالفة' })
    expect(ownerCardState(item, true)).toMatchObject({
      status: { label: 'مخفي من الإدارة', tone: 'warning' },
      isFaded: true,
      hiddenReason: 'صور مخالفة',
    })
  })

  it.each([
    ['ACTIVE', 'مخفي مؤقتًا'],
    ['RENTED', 'مخفي مؤقتًا'],
    ['ARCHIVED', 'مؤرشف'],
    ['SOLD', 'مباع'],
  ])('while the account waits to be deleted, a %s listing reads «%s»', (status, label) => {
    expect(ownerCardState(myListing('buses', { ...rental, status }), true).status.label).toBe(label)
  })
})
