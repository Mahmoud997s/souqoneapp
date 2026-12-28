import type { AxiosRequestConfig, AxiosResponse } from 'axios'
import { axiosOk } from '../../../__tests__/helpers/typedFixtures'
import { answerGet as answerList, browseServer } from '../../browse/__tests__/browseServer'

/** A row of the server's «all», as PostgreSQL returns a car and a part. */
const row = (entityType: string, id: string, title: string) => ({
  id,
  title,
  price: '4500',
  currency: 'OMR',
  dealType: 'SALE',
  status: 'ACTIVE',
  images: [],
  governorateRef: { id: 1, nameAr: 'مسقط' },
  _entityType: entityType,
})

const section = (entityType: string, name: string, total: number) => ({
  entityType,
  total,
  items: Array.from({ length: Math.min(total, 2) }, (_, index) => row(entityType, `${entityType}-${index + 1}`, `${name} ${index + 1}`)),
})

/** Cars with more than are shown, parts with just what is shown, buses with none, and a section the app has no page for. */
export const SECTIONS_ANSWER = {
  sections: [section('listings', 'سيارة', 7), section('parts', 'قطعة', 2), section('buses', 'باص', 0), section('jobs', 'وظيفة', 3)],
}

export const SUGGESTIONS = [
  { id: 's1', title: 'كامري 2020 نظيفة', highlighted: '', entityType: 'listings' },
  { id: 's2', title: 'صدام كامري', highlighted: '', entityType: 'parts' },
]

export const searchServer = {
  sections: SECTIONS_ANSWER as unknown,
  suggestions: (): unknown => SUGGESTIONS,
}
const FACTORY = { ...searchServer }

export function resetSearchServer(changes: Partial<typeof searchServer> = {}) {
  Object.assign(searchServer, FACTORY, changes)
}

/** The questions asked of one address, in order. */
export const asked = (path: string) => browseServer.asked.filter((ask) => ask.path === path).map(({ params }) => params)

export async function answerGet(path: string, config?: AxiosRequestConfig): Promise<AxiosResponse> {
  if (path !== '/search' && path !== '/search/autocomplete') return answerList(path, config)
  browseServer.asked.push({ path, params: JSON.parse(JSON.stringify(config?.params)) })
  const answer = await (path === '/search' ? searchServer.sections : searchServer.suggestions())
  if (answer instanceof Error) throw answer
  return axiosOk(answer)
}
