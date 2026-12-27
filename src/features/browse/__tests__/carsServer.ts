import type { AxiosRequestConfig, AxiosResponse } from 'axios'
import { axiosOk } from '../../../__tests__/helpers/typedFixtures'
import type { CarBrand, CarModelItem, CarTrimItem } from '../../../api/cars'
import type { CarsQuery } from '../../../types/contracts/carsQuery'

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

/** One row of GET /listings: Prisma's decimals come as strings. */
const carRow = (number: number) => ({
  id: `car-${number}`,
  title: `سيارة ${number}`,
  price: '4500',
  currency: 'OMR',
  dealType: 'SALE',
  status: 'ACTIVE',
  make: 'Toyota',
  model: 'Camry',
  year: 2022,
  images: [],
  sellerId: 'seller-1',
  governorateRef: { id: 1, nameAr: 'مسقط' },
})

/** How a request to the list goes: how many cars it finds, or why it fails. */
type ListAnswer = number | Error

/** Stands in for the server at `apiClient.get`. */
export const carsServer = {
  /** What a question to the list finds. */
  answerTo: (_query: CarsQuery): ListAnswer | Promise<ListAnswer> => 3,
  brandsFail: false,
  /** Every question asked, in order. */
  asked: [] as { path: string; params: CarsQuery }[],
}
const FACTORY = { ...carsServer }

export function resetCarsServer(changes: Partial<typeof carsServer> = {}) {
  Object.assign(carsServer, FACTORY, { asked: [] }, changes)
}

/** The questions to the list, without the counts that the filters' button asks for. */
export const listQuestions = () => questions(({ limit }) => limit !== 1)
export const countQuestions = () => questions(({ limit }) => limit === 1)
const questions = (isWanted: (query: CarsQuery) => boolean) =>
  carsServer.asked.filter(({ path, params }) => path === '/listings' && isWanted(params)).map(({ params }) => params)

export async function answerGet(path: string, config?: AxiosRequestConfig): Promise<AxiosResponse> {
  const params = { ...config?.params }
  carsServer.asked.push({ path, params })
  if (path === '/listings') return axiosOk(await listPage(params))
  if (path === '/cars/brands') {
    if (carsServer.brandsFail) throw new Error('no brands')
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

async function listPage(query: CarsQuery) {
  const total = await carsServer.answerTo(query)
  if (total instanceof Error) throw total
  const { page = 1, limit = 20 } = query
  const before = (page - 1) * limit
  const count = Math.max(0, Math.min(limit, total - before))
  return {
    items: Array.from({ length: count }, (_, index) => carRow(before + index + 1)),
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
