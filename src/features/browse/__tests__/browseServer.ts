import type { AxiosRequestConfig, AxiosResponse } from 'axios'
import { axiosOk } from '../../../__tests__/helpers/typedFixtures'
import type { CarBrand, CarModelItem, CarTrimItem } from '../../../api/cars'
import type { BusManufacturer } from '../../../types/bus.types'
/** A question to the list of any section. */
export type ListQuery = { [name: string]: unknown; page?: number; limit?: number }

const brand = (slug: string, name: string, nameAr: string): CarBrand => ({
  id: `brand-${slug}`,
  slug,
  name,
  nameAr,
  isPopular: false,
  modelCount: 1,
})
const trim = (id: string, name: string, nameAr: string): CarTrimItem => ({
  id,
  name,
  nameAr,
  slug: id,
  yearFrom: 2018,
  yearTo: 2026,
  engineCapacity: null,
  cylinders: null,
  horsepower: null,
  torque: null,
  driveType: null,
  transmission: null,
  fuelType: null,
  seats: null,
  isFullOption: false,
})

/** By name, as the server orders them. */
const BRANDS = [
  brand('audi', 'Audi', 'أودي'),
  brand('kia', 'Kia', 'كيا'),
  brand('nissan', 'Nissan', 'نيسان'),
  brand('toyota', 'Toyota', 'تويوتا'),
]
const MODELS: Record<string, CarModelItem[]> = {
  'brand-toyota': [{ id: 'camry', name: 'Camry', nameAr: 'كامري', slug: 'camry', yearCount: 9 }],
  'brand-nissan': [{ id: 'patrol', name: 'Patrol', nameAr: null, slug: 'patrol', yearCount: 9 }],
}
const TRIMS: Record<string, CarTrimItem[]> = { camry: [trim('glx', 'GLX', 'جي إل إكس')] }

/** The makers people look for most, and one they do not. */
const BUS_MAKERS: BusManufacturer[] = [
  ['Ankai', 'أنكاي'],
  ['Ashok Leyland', 'أشوك ليلاند'],
  ['Higer', 'هايجر'],
  ['Hyundai', 'هيونداي'],
  ['King Long', 'كينج لونج'],
  ['Mercedes-Benz', 'مرسيدس'],
  ['Nissan', 'نيسان'],
  ['Tata', 'تاتا'],
  ['Toyota', 'تويوتا'],
  ['Volvo', 'فولفو'],
  ['Yutong', 'يوتونج'],
].map(([name, nameAr]) => ({ id: `maker-${name}`, name, nameAr }))

/** What every row holds, whatever the section. Prisma's decimals come as strings. */
const row = (id: string, title: string) => ({
  id,
  title,
  price: '4500',
  currency: 'OMR',
  dealType: 'SALE',
  status: 'ACTIVE',
  year: 2022,
  images: [],
  governorateRef: { id: 1, nameAr: 'مسقط' },
})
/** One row of each section's list. */
const ROWS: Record<string, (number: number) => object> = {
  '/listings': (number) => ({ ...row(`car-${number}`, `سيارة ${number}`), make: 'Toyota', model: 'Camry', sellerId: 'seller-1' }),
  '/buses': (number) => ({ ...row(`bus-${number}`, `باص ${number}`), make: 'يوتونج', busType: 'LARGE_BUS', capacity: 45 }),
  '/parts': (number) => ({ ...row(`part-${number}`, `قطعة ${number}`), partCategory: 'BRAKES', compatibleMakes: ['all'] }),
  '/services': (number) => ({ ...row(`service-${number}`, `خدمة ${number}`), serviceType: 'TOWING', providerType: 'MOBILE', priceFrom: '5' }),
  '/operators': (number) => ({
    ...row(`operator-${number}`, `مشغل ${number}`),
    operatorType: 'OPERATOR',
    experienceYears: 8,
    dailyRate: '30',
    isAvailableForWork: true,
    userId: `user-${number}`,
  }),
  '/equipment': (number) => ({ ...row(`machine-${number}`, `معدة ${number}`), equipmentType: 'EXCAVATOR', hoursUsed: 900 }),
}

/** How a request to the list goes: how many ads it finds, or why it fails. */
type ListAnswer = number | Error

/** Stands in for the server at `apiClient.get`. */
export const browseServer = {
  /** What a question to the list finds. */
  answerTo: (_query: ListQuery): ListAnswer | Promise<ListAnswer> => 3,
  brandsFail: false,
  /** The reader's own cards in the operators' directory, or why they do not come. */
  myOperators: [] as object[] | Promise<object[]>,
  /** Every question asked, in order. */
  asked: [] as { path: string; params: ListQuery }[],
}
const FACTORY = { ...browseServer }

export function resetServer(changes: Partial<typeof browseServer> = {}) {
  Object.assign(browseServer, FACTORY, { asked: [] }, changes)
}

/** The questions to the list, without the counts that the filters' button asks for. */
export const listQuestions = () => questions(({ limit }) => limit !== 1)
export const countQuestions = () => questions(({ limit }) => limit === 1)
const questions = (isWanted: (query: ListQuery) => boolean) =>
  browseServer.asked.filter(({ path, params }) => path in ROWS && isWanted(params)).map(({ params }) => params)

export async function answerGet(path: string, config?: AxiosRequestConfig): Promise<AxiosResponse> {
  const params = { ...config?.params }
  browseServer.asked.push({ path, params })
  if (ROWS[path]) return axiosOk(await listPage(ROWS[path], params))
  if (path === '/operators/my') return axiosOk(await browseServer.myOperators)
  if (path === '/buses/manufacturers') return axiosOk(BUS_MAKERS)
  if (path === '/cars/brands') {
    if (browseServer.brandsFail) throw new Error('no brands')
    return axiosOk(BRANDS)
  }
  const [, brandId] = path.match(/^\/cars\/brands\/(.+)\/models$/) ?? []
  if (brandId) return axiosOk(MODELS[brandId] ?? [])
  const [, modelId] = path.match(/^\/cars\/models\/(.+)\/trims$/) ?? []
  if (modelId) return axiosOk(TRIMS[modelId] ?? [])
  if (path === '/locations/governorates') {
    return axiosOk([
      { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
      { id: 2, nameAr: 'ظفار', nameEn: 'Dhofar' },
    ])
  }
  if (path === '/locations/wilayas') {
    return axiosOk(params.governorateId === 2 ? [{ id: 20, nameAr: 'صلالة', nameEn: 'Salalah', governorateId: 2 }] : [])
  }
  return axiosOk([])
}

async function listPage(rowOf: (number: number) => object, query: ListQuery) {
  const total = await browseServer.answerTo(query)
  if (total instanceof Error) throw total
  const { page = 1, limit = 20 } = query
  const before = (page - 1) * limit
  const count = Math.max(0, Math.min(limit, total - before))
  return {
    items: Array.from({ length: count }, (_, index) => rowOf(before + index + 1)),
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  }
}

/** What axios throws when the phone has no connection, when the answer takes too long, and when the server refuses. */
export const failures = {
  offline: () => failure({ code: 'ERR_NETWORK' }),
  timeout: () => failure({ code: 'ECONNABORTED' }),
  busy: () => failure({ response: { status: 429 } }),
  server: () => failure({ response: { status: 500 } }),
}
const failure = (how: { code: string } | { response: { status: number } }) =>
  Object.assign(new Error('Request failed'), { isAxiosError: true, ...how })
