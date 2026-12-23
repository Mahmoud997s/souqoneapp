import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderHook } from '@testing-library/react-native'
import {
  useCarsBottomBar,
  useBusesBottomBar,
  useEquipmentBottomBar,
  usePartsBottomBar,
  useServicesBottomBar,
} from '../../components/navigation/useDepartmentBottomBar'
import { UNIFIED_BOTTOM_BAR_HEIGHT } from '../../components/navigation/UnifiedBottomBar'

// Mock expo-router
let mockPathname = '/cars/browse'
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
  usePathname: () => mockPathname,
  useFocusEffect: (cb: () => void) => {
    require('react').useEffect(cb, [cb])
  },
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  },
}))

jest.mock('../../store/authStore', () => ({
  useAuthStore: () => ({
    isLoggedIn: false,
    user: null,
  }),
}))

jest.mock('../../components/ui/DraftResumePrompt', () => ({
  navigateToCarForm: jest.fn(),
  navigateToBusForm: jest.fn(),
  navigateToEquipmentForm: jest.fn(),
  navigateToPartForm: jest.fn(),
  navigateToServiceForm: jest.fn(),
  showDraftResumePrompt: jest.fn(),
  hasMeaningfulPostData: jest.fn(),
}))

describe('D-182a14: Browse pages keep their department bottom bar', () => {
  const browseFiles = [
    {
      screen: 'CarsBrowseScreen',
      path: path.resolve(__dirname, '../../../app/cars/browse.tsx'),
      expectedBar: 'CarsBottomBar',
      importPath: '../../src/components/cars/CarsBottomBar',
    },
    {
      screen: 'BusesBrowseScreen',
      path: path.resolve(__dirname, '../../../app/buses/browse.tsx'),
      expectedBar: 'BusesBottomBar',
      importPath: '../../src/components/buses/BusesBottomBar',
    },
    {
      screen: 'EquipmentBrowseScreen',
      path: path.resolve(__dirname, '../../../app/equipment/browse.tsx'),
      expectedBar: 'EquipmentBottomBar',
      importPath: '../../src/components/equipment/EquipmentBottomBar',
    },
    {
      screen: 'PartsBrowseScreen',
      path: path.resolve(__dirname, '../../../app/parts/browse.tsx'),
      expectedBar: 'PartsBottomBar',
      importPath: '../../src/components/parts/PartsBottomBar',
    },
    {
      screen: 'ServicesBrowseScreen',
      path: path.resolve(__dirname, '../../../app/services/browse.tsx'),
      expectedBar: 'ServicesBottomBar',
      importPath: '../../src/components/services/ServicesBottomBar',
    },
    {
      screen: 'OperatorsBrowseScreen',
      path: path.resolve(__dirname, '../../../app/equipment/operators/browse.tsx'),
      expectedBar: 'EquipmentBottomBar',
      importPath: '../../../src/components/equipment/EquipmentBottomBar',
    },
  ]

  browseFiles.forEach(({ screen, path: filePath, expectedBar, importPath }) => {
    describe(`${screen} static contract`, () => {
      const source = fs.readFileSync(filePath, 'utf8')

      it(`imports ${expectedBar} and UNIFIED_BOTTOM_BAR_HEIGHT`, () => {
        expect(source).toContain(expectedBar)
        expect(source).toContain(importPath)
        expect(source).toContain('UNIFIED_BOTTOM_BAR_HEIGHT')
      })

      it(`renders <${expectedBar} /> at the screen root`, () => {
        expect(source).toMatch(new RegExp(`<${expectedBar}(\\s+[^>]*?)?\\s*/>`, 'm'))
      })

      it('allocates bottom padding >= UNIFIED_BOTTOM_BAR_HEIGHT in list content', () => {
        expect(source).toMatch(/paddingBottom:\s*UNIFIED_BOTTOM_BAR_HEIGHT/)
      })
    })
  })

  describe('Dynamic activeTab routing logic via useDepartmentBottomBar', () => {
    it.each([
      ['/cars/browse', useCarsBottomBar, 'browse'],
      ['/buses/browse', useBusesBottomBar, 'browse'],
      ['/equipment/browse', useEquipmentBottomBar, 'browse'],
      ['/equipment/operators/browse', useEquipmentBottomBar, 'operators'],
      ['/parts/browse', usePartsBottomBar, 'browse'],
      ['/services/browse?gov=muscat', useServicesBottomBar, 'browse'],
    ])('on %s the open page has the selected tab', async (pathname, useSectionBar, selected) => {
      mockPathname = pathname
      const { result } = await renderHook(() => useSectionBar())
      expect(result.current.activeTab).toBe(selected)
    })
  })
})
