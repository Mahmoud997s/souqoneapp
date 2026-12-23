import fs from 'node:fs'
import path from 'node:path'
import React, { useEffect } from 'react'
import { Text } from 'react-native'
import { act, fireEvent } from '@testing-library/react-native'
import { Stack, Tabs, router } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'
import { redirectSystemPath } from '../../../app/+native-intent'
import {
  useBusesBottomBar,
  useCarsBottomBar,
  useEquipmentBottomBar,
  usePartsBottomBar,
  useServicesBottomBar,
} from '../../components/navigation/useDepartmentBottomBar'
import { HOME_CATEGORIES } from '../../constants/homeCategories'

const ROOT = path.resolve(__dirname, '../../..')
const SECTIONS = ['cars', 'services', 'parts', 'equipment', 'buses']

/** The app's own code: tests and the sections kept out of the app aside. */
function sourceFiles(dir: string): string[] {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) return ['__tests__', '_parked'].includes(entry.name) ? [] : sourceFiles(file)
    return /(?<!\.(spec|test))\.tsx?$/.test(entry.name) ? [file] : []
  })
}

describe('a section opens on its browse page', () => {
  it.each(SECTIONS)('%s from the home', (section) => {
    expect(HOME_CATEGORIES.find(({ id }) => id === section)?.route).toBe(`/${section}/browse`)
  })

  it('no page sends anyone to a section without its browse page', () => {
    const bareSection = /(router\.\w+\(|[rR]oute=|pathname:|route:)\s*['"`]\/(cars|services|parts|equipment|buses)\/?['"`?]/
    const leftovers = [...sourceFiles('app'), ...sourceFiles('src')].filter((file) =>
      bareSection.test(fs.readFileSync(path.join(ROOT, file), 'utf8'))
    )
    expect(leftovers).toEqual([])
  })
})

describe('links from outside the app', () => {
  it.each(SECTIONS)('the front page of %s on the website opens its browse page', (section) => {
    const browse = `/${section}/browse`
    expect(redirectSystemPath({ path: `https://souqoneom.com/${section}`, initial: true })).toBe(browse)
    expect(redirectSystemPath({ path: `https://souqoneom.com/${section}/`, initial: false })).toBe(browse)
    expect(redirectSystemPath({ path: `souqone://${section}`, initial: true })).toBe(browse)
    expect(redirectSystemPath({ path: `/${section}`, initial: true })).toBe(browse)
  })

  it('keeps what the link filters by', () => {
    expect(redirectSystemPath({ path: 'https://souqoneom.com/cars?make=Toyota', initial: true })).toBe(
      '/cars/browse?make=Toyota'
    )
  })

  it.each([
    'https://souqoneom.com/',
    'https://souqoneom.com/cars/123',
    'https://souqoneom.com/cars/browse?make=Toyota',
    'https://souqoneom.com/s/cars/123',
    'https://souqoneom.com/operators',
    'souqone://cars/123',
    'souqone:///',
    '/chat/7',
  ])('leaves %s alone', (link) => {
    expect(redirectSystemPath({ path: link, initial: true })).toBe(link)
  })
})

describe('moving between a section and the pages around it', () => {
  const homeOpened = jest.fn()
  const equipmentOpened = jest.fn()

  function Home() {
    useEffect(() => homeOpened(), [])
    return <Text>home</Text>
  }

  function EquipmentBrowse() {
    useEffect(() => equipmentOpened(), [])
    return <Text>equipment</Text>
  }

  function sectionPage(useSectionBar: typeof useCarsBottomBar) {
    return function SectionPage() {
      const { tabs, handleTabPress } = useSectionBar()
      return tabs.map((tab) => (
        <Text key={tab.id} onPress={() => handleTabPress(tab)}>
          {tab.label}
        </Text>
      ))
    }
  }

  const pages = {
    _layout: () => <Stack />,
    '(tabs)/_layout': () => (
      <Tabs>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="search" />
      </Tabs>
    ),
    '(tabs)/index': Home,
    '(tabs)/search': () => <Text>search</Text>,
    'cars/browse': sectionPage(useCarsBottomBar),
    'services/browse': sectionPage(useServicesBottomBar),
    'parts/browse': sectionPage(usePartsBottomBar),
    'buses/browse': sectionPage(useBusesBottomBar),
    'equipment/_layout': () => <Stack />,
    'equipment/browse': EquipmentBrowse,
    'equipment/operators/browse': sectionPage(useEquipmentBottomBar),
  }

  beforeEach(() => jest.clearAllMocks())

  it.each(['/cars/browse', '/services/browse', '/parts/browse', '/buses/browse', '/equipment/operators/browse'] as const)(
    '«الرئيسية» on %s goes back to the home that is already open',
    async (section) => {
      const app = await renderRouter(pages, { initialUrl: '/' })
      await act(async () => router.push(section))
      expect(app.getPathname()).toBe(section)

      await fireEvent.press(app.getByText('الرئيسية'))

      expect(app.getPathname()).toBe('/')
      expect(router.canGoBack()).toBe(false)
      expect(homeOpened).toHaveBeenCalledTimes(1)
    }
  )

  it('«الرئيسية» opens the home, not the search tab the section was opened from', async () => {
    const app = await renderRouter(pages, { initialUrl: '/search' })
    await act(async () => router.push('/cars/browse'))
    await fireEvent.press(app.getByText('الرئيسية'))
    expect(app.getPathname()).toBe('/')
  })

  it('«الرئيسية» opens the home when a link opened the section', async () => {
    const app = await renderRouter(pages, { initialUrl: '/cars/browse' })
    await fireEvent.press(app.getByText('الرئيسية'))
    expect(app.getPathname()).toBe('/')
    expect(router.canGoBack()).toBe(false)
  })

  it('the equipment page stays open under the operators, so coming back does not load it again', async () => {
    const app = await renderRouter(pages, { initialUrl: '/' })
    await act(async () => router.push('/equipment/browse'))
    await act(async () => router.push('/equipment/operators/browse'))
    await act(async () => router.dismissTo('/equipment/browse'))
    expect(app.getPathname()).toBe('/equipment/browse')
    expect(equipmentOpened).toHaveBeenCalledTimes(1)
  })
})
