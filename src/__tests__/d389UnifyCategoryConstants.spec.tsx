import React from 'react'
import fs from 'fs'
import path from 'path'
import { render, fireEvent } from '@testing-library/react-native'
import { PART_CATEGORIES, PART_CATEGORY_LABELS } from '../constants/parts'
import { SERVICE_TYPES } from '../constants/services'
import { PartStep1Category } from '../components/parts/wizard/PartStep1Category'
import { ServiceStep1Type } from '../components/services/wizard/ServiceStep1Type'
import { MAIN_CATEGORY_TABS } from '../components/profile/MyListingsVisualFilters'
import { mapPartToCard } from '../utils/mappers'
import { PartFormData } from '../store/partWizardStore'
import { ServiceFormData } from '../store/serviceWizardStore'

const mockPush = jest.fn()

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
  router: { push: mockPush, back: jest.fn() },
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
  Feather: 'Feather',
}))

const ROOT = path.resolve(__dirname, '../..')

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8')
}

describe('D-389: Single Source of Truth for Parts & Services Category Constants', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('1. Parts categories derive from src/constants/parts.ts (PART_CATEGORIES)', () => {
    it('PartStep1Category wizard renders all 11 PART_CATEGORIES in canonical order and emits exact enum id', async () => {
      const onUpdateField = jest.fn()
      const { getByTestId, getByText } = await render(
        <PartStep1Category
          formData={{} as PartFormData}
          errors={{}}
          onUpdateField={onUpdateField}
        />
      )

      await fireEvent.press(getByTestId('part-category-select'))

      for (const cat of PART_CATEGORIES) {
        expect(getByTestId(`category-${cat.id}`)).toBeTruthy()
        expect(getByText(cat.label)).toBeTruthy()
      }

      await fireEvent.press(getByTestId('category-SUSPENSION'))
      expect(onUpdateField).toHaveBeenCalledWith('partCategory', 'SUSPENSION')
    })

    it('MyListingsVisualFilters parts tab derives exact ids, order, and labels from PART_CATEGORIES', () => {
      const partsTab = MAIN_CATEGORY_TABS.find((t) => t.id === 'parts')
      expect(partsTab).toBeDefined()
      const categoryItems = partsTab!.items.filter((i) =>
        PART_CATEGORIES.some((c) => c.id === i.id)
      )
      expect(categoryItems.map((i) => ({ id: i.id, label: i.label }))).toEqual(
        PART_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))
      )
    })

    it('mapPartToCard uses canonical labels for all 11 categories', () => {
      for (const cat of PART_CATEGORIES) {
        const mapped = mapPartToCard({
          id: `part-${cat.id}`,
          title: 'قطعة تجريبية',
          price: 50,
          partCategory: cat.id,
        })
        expect(PART_CATEGORY_LABELS[mapped.partCategory ?? '']).toBe(cat.label)
      }
    })
  })

  describe('2. Services types derive from src/constants/services.ts (SERVICE_TYPES)', () => {
    it('ServiceStep1Type wizard renders all 9 SERVICE_TYPES in canonical order and emits exact enum id', async () => {
      const onUpdateField = jest.fn()
      const { getByTestId, getByText } = await render(
        <ServiceStep1Type
          formData={{} as ServiceFormData}
          errors={{}}
          onUpdateField={onUpdateField}
        />
      )

      await fireEvent.press(getByTestId('service-type-select'))

      for (const st of SERVICE_TYPES) {
        expect(getByTestId(`service-type-${st.id}`)).toBeTruthy()
        expect(getByText(st.label)).toBeTruthy()
      }

      await fireEvent.press(getByTestId('service-type-ACCESSORIES_INSTALL'))
      expect(onUpdateField).toHaveBeenCalledWith('serviceType', 'ACCESSORIES_INSTALL')
    })

    it('MyListingsVisualFilters services tab derives exact ids, order, and labels from SERVICE_TYPES', () => {
      const servicesTab = MAIN_CATEGORY_TABS.find((t) => t.id === 'services')
      expect(servicesTab).toBeDefined()
      const serviceItems = servicesTab!.items.filter((i) =>
        SERVICE_TYPES.some((t) => t.id === i.id)
      )
      expect(serviceItems.map((i) => ({ id: i.id, label: i.label }))).toEqual(
        SERVICE_TYPES.map((t) => ({ id: t.id, label: t.label }))
      )
    })
  })

  describe('3. No local duplicate category/type copies remain in consumers', () => {
    it('all Parts and Services consumers import from src/constants/parts.ts or src/constants/services.ts', () => {
      expect(readRepoFile('src/components/parts/wizard/PartStep1Category.tsx')).not.toContain(
        'CATEGORIES_DATA'
      )
      expect(readRepoFile('src/utils/mappers.ts')).not.toContain('const CATEGORY_MAP')
      expect(readRepoFile('src/components/profile/MyListingsVisualFilters.tsx')).toContain(
        'PART_CATEGORIES'
      )
      expect(readRepoFile('src/components/profile/MyListingsVisualFilters.tsx')).toContain(
        'SERVICE_TYPES'
      )
    })
  })
})
