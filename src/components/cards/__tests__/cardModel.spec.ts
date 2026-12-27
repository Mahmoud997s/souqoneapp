import { mapBusToCard, mapEquipmentToCard, mapListingToCard, mapPartToCard, mapServiceToCard } from '../../../utils/mappers'
import { pickMark } from '../model/cardMark'
import { getCardModel } from '../model/cardModel'

const car = { id: 'car-1', title: 'تويوتا كامري', dealType: 'SALE', price: 8500, condition: 'USED', year: 2021, mileage: 64000, transmission: 'AUTOMATIC', fuelType: 'PETROL' }
const bus = { id: 'bus-1', title: 'تويوتا كوستر', dealType: 'SALE', price: 18500, condition: 'USED', capacity: 30, year: 2020, mileage: 120000, transmission: 'MANUAL' }
const digger = { id: 'eq-1', title: 'حفار كاتربيلر', dealType: 'SALE', price: 25000, condition: 'USED', equipmentType: 'EXCAVATOR', year: 2019, hoursUsed: 3500, make: 'كاتربيلر' }
const part = { id: 'part-1', title: 'فحمات فرامل', dealType: 'SALE', price: 12, condition: 'NEW', partCategory: 'BRAKES', compatibleMakes: ['toyota'], partNumber: '04465-33450' }
const service = { id: 'srv-1', title: 'مركز صيانة', priceFrom: 15, serviceType: 'MAINTENANCE', providerType: 'WORKSHOP' }

const labels = (model: ReturnType<typeof getCardModel>) => model.specs.map((spec) => spec.label)

describe('getCardModel', () => {
  it.each([
    ['car', mapListingToCard(car), 'LISTING', 'مستعمل', ['2021', '64 ألف كم', 'أوتوماتيك']],
    ['bus', mapBusToCard(bus), 'BUS_LISTING', 'مستعمل', ['30 مقعد', '2020', '120 ألف كم']],
    ['equipment', mapEquipmentToCard(digger), 'EQUIPMENT_LISTING', 'مستعملة', ['حفار', '2019', '3,500 ساعة']],
    ['part', mapPartToCard(part), 'SPARE_PART', 'جديد', ['فرامل', 'تويوتا', '04465-33450']],
    ['service', mapServiceToCard(service), 'CAR_SERVICE', null, ['صيانة', 'ورشة']],
  ])('a complete %s shows its own mark and three facts', (_section, item, entityType, mark, specs) => {
    const model = getCardModel(item)
    expect(model).toMatchObject({ entityType, mark })
    expect(labels(model)).toEqual(specs)
  })

  it.each([
    ['the fuel for a car with no mileage', mapListingToCard({ ...car, mileage: null }), ['2021', 'أوتوماتيك', 'بترول']],
    ['the gearbox for a bus with no seats', mapBusToCard({ ...bus, capacity: null }), ['2020', '120 ألف كم', 'عادي']],
    ['the make for equipment with no hours', mapEquipmentToCard({ ...digger, hoursUsed: null }), ['حفار', '2019', 'كاتربيلر']],
  ])('shows %s', (_case, item, specs) => {
    expect(labels(getCardModel(item))).toEqual(specs)
  })

  it.each([
    ['seats', mapBusToCard({ ...bus, capacity: 7 }), '7 مقاعد'],
    ['hours', mapEquipmentToCard({ ...digger, hoursUsed: 5 }), '5 ساعات'],
  ])('counts a few %s as Arabic counts them', (_what, item, fact) => {
    expect(labels(getCardModel(item))).toContain(fact)
  })

  it('shows no facts, no mark and "اسأل عن السعر" when the listing has only a name', () => {
    const model = getCardModel(mapListingToCard({ id: 'car-2', title: 'سيارة' }))
    expect(model).toMatchObject({ title: 'سيارة', priceLabel: 'اسأل عن السعر', isNegotiable: false, mark: null, specs: [] })
  })

  describe('a rental', () => {
    const rent = { dealType: 'RENTAL', dailyPrice: 45 }

    it.each([
      ['car with a driver', mapListingToCard({ ...car, ...rent, withDriver: true }), ['2021', '64 ألف كم', 'مع سايق']],
      ['car alone', mapListingToCard({ ...car, ...rent }), ['2021', '64 ألف كم', 'أوتوماتيك']],
      ['bus with a driver', mapBusToCard({ ...bus, ...rent, withDriver: true }), ['30 مقعد', '2020', 'مع سايق']],
      ['bus alone', mapBusToCard({ ...bus, ...rent }), ['30 مقعد', '2020', '120 ألف كم']],
      ['digger with its operator', mapEquipmentToCard({ ...digger, ...rent, withOperator: true }), ['حفار', '2019', 'مع مشغّل']],
      ['digger alone', mapEquipmentToCard({ ...digger, ...rent }), ['حفار', '2019', '3,500 ساعة']],
    ])('of a %s says who drives, or the usual facts', (_case, item, specs) => {
      const model = getCardModel(item)
      expect(model.mark).toBe('إيجار')
      expect(labels(model)).toEqual(specs)
    })

    it('brings back the fact the driver replaced when another one is missing', () => {
      const noMileage = mapListingToCard({ ...car, ...rent, withDriver: true, mileage: null })
      expect(labels(getCardModel(noMileage))).toEqual(['2021', 'مع سايق', 'أوتوماتيك'])
    })
  })

  it('gives equipment sold with its operator its hours, and says the operator on the photo', () => {
    const sold = getCardModel(mapEquipmentToCard({ ...digger, withOperator: true }))
    expect(sold.mark).toBe('مع مشغّل')
    expect(labels(sold)).toEqual(['حفار', '2019', '3,500 ساعة'])
  })

  it('marks a sale with a contract or a driver before its condition', () => {
    expect(getCardModel(mapBusToCard({ ...bus, hasContract: true })).mark).toBe('بيع بعقد')
    expect(getCardModel(mapBusToCard({ ...bus, withDriver: true })).mark).toBe('مع سايق')
    expect(getCardModel(mapListingToCard({ ...car, withDriver: true })).mark).toBe('مع سايق')
  })

  it('marks a wanted listing before its condition, and keeps the condition as a fact of a part', () => {
    expect(getCardModel(mapListingToCard({ ...car, dealType: 'WANTED' })).mark).toBe('مطلوب')

    const wantedPart = getCardModel(mapPartToCard({ ...part, dealType: 'WANTED' }))
    expect(wantedPart.mark).toBe('مطلوب')
    expect(labels(wantedPart)).toEqual(['فرامل', 'تويوتا', 'جديد'])

    const wantedOriginal = mapPartToCard({ ...part, dealType: 'WANTED', isOriginal: true, compatibleMakes: [] })
    expect(labels(getCardModel(wantedOriginal))).toEqual(['فرامل', 'جديد', 'أصلي'])
  })

  it('never says the same thing on the photo and under the title', () => {
    const original = getCardModel(mapPartToCard({ ...part, isOriginal: true }))
    expect(original.mark).toBe('أصلي')
    expect(labels(original)).toEqual(['فرامل', 'تويوتا', 'جديد'])

    const mobile = getCardModel(mapServiceToCard({ ...service, isHomeService: true, providerType: 'MOBILE' }))
    expect(mobile.mark).toBe('خدمة متنقلة')
    expect(labels(mobile)).toEqual(['صيانة'])
  })

  it('hides a make it cannot name, so no code reaches the card', () => {
    expect(labels(getCardModel(mapPartToCard({ ...part, compatibleMakes: ['7f3a-unknown'] })))).toEqual(['فرامل', '04465-33450'])
  })

  it('says of a part for every make that it fits them all', () => {
    expect(labels(getCardModel(mapPartToCard({ ...part, compatibleMakes: ['all'] })))).toContain('تناسب كل الماركات')
  })

  describe('a service that says when it works', () => {
    const daily = mapServiceToCard({
      ...service,
      workingDays: ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'],
      workingHoursOpen: '09:00',
      workingHoursClose: '17:00',
    })
    afterEach(() => jest.useRealTimers())

    it.each([
      ['open at noon in Oman', '2026-12-23T08:00:00Z', 'فاتح الحين'],
      ['unmarked at night', '2026-12-23T20:00:00Z', null],
    ])('is %s', (_case, now, mark) => {
      jest.useFakeTimers({ now: new Date(now) })
      expect(getCardModel(daily).mark).toBe(mark)
    })
  })

  it('names a vehicle with no title by its make, its model and its year', () => {
    const nameless = mapListingToCard({ id: 'c1', make: 'Nissan', model: 'Patrol', year: 2021 })
    expect(getCardModel(nameless).title).toBe('Nissan Patrol 2021')
  })

  it('offers to negotiate a sale and not a rental', () => {
    expect(getCardModel(mapListingToCard({ ...car, isPriceNegotiable: true })).isNegotiable).toBe(true)
    const rental = { ...car, dealType: 'RENTAL', dailyPrice: 14, isPriceNegotiable: true }
    expect(getCardModel(mapListingToCard(rental))).toMatchObject({ isNegotiable: false, priceLabel: '14 ر.ع / يوم' })
  })

  it('shares the name, the price and the page of the listing', () => {
    expect(getCardModel(mapBusToCard(bus)).shareMessage).toBe(
      'شاهد هذا الباص المعروض على سوق ون: تويوتا كوستر\nالسعر: 18,500 ر.ع\nhttps://souqoneom.com/s/bus/bus-1',
    )
  })
})

describe('pickMark', () => {
  it('takes the most important mark whatever order they were found in', () => {
    const found = {
      USED: 'مستعمل', REFURBISHED: 'مجدد', LIKE_NEW: 'شبه جديد', NEW: 'جديد', OPEN: 'فاتح الحين', ORIGINAL: 'أصلي',
      MOBILE: 'خدمة متنقلة', DRIVER: 'مع سايق', CONTRACT: 'بيع بعقد', RENTAL: 'إيجار', WANTED: 'مطلوب',
    }
    const order: string[] = []
    const left: Parameters<typeof pickMark>[0] = { ...found }
    for (let mark = pickMark(left); mark; mark = pickMark(left)) {
      order.push(mark)
      for (const [kind, label] of Object.entries(found)) if (label === mark) Object.assign(left, { [kind]: undefined })
    }
    expect(order).toEqual([
      'مطلوب', 'إيجار', 'بيع بعقد', 'مع سايق', 'خدمة متنقلة', 'أصلي', 'فاتح الحين', 'جديد', 'شبه جديد', 'مجدد', 'مستعمل',
    ])
  })
})
