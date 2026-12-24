import fs from 'node:fs'
import path from 'node:path'
import { HOME_BANNERS } from '../constants/homeBanners'
import { postEntryRoute } from '../navigation/listingRoutes'
import { parseEquipmentInitialFilters } from '../utils/browse-filters/equipmentBrowseFilters'

const APP = path.resolve(__dirname, '../../app')

describe('the pages the home banners open', () => {
  it.each(HOME_BANNERS.map(({ id, route }) => [id, route]))('%s opens %s, which exists', (_id, route) => {
    expect(fs.existsSync(path.join(APP, `${route}.tsx`))).toBe(true)
  })

  it('the free ad starts where the add button does', () => {
    expect(HOME_BANNERS.find(({ id }) => id === 'post')?.route).toBe(postEntryRoute())
  })

  it('the equipment page takes the filter it is opened with', () => {
    const filters = HOME_BANNERS.find(({ id }) => id === 'equipment')?.filters ?? {}
    expect(parseEquipmentInitialFilters(filters)).toEqual({ dealType: 'RENTAL' })
  })
})
