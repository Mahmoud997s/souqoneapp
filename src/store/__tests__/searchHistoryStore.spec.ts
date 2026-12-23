import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, cleanup, renderHook } from '@testing-library/react-native'
import { useSearchHistory } from '../../hooks/useSearchHistory'
import { useSearchHistoryStore } from '../searchHistoryStore'

const KEY = '@souqone_recent_searches'
const store = () => useSearchHistoryStore.getState()
const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null')

beforeEach(async () => {
  await AsyncStorage.clear()
  useSearchHistoryStore.setState({ terms: [], hydrated: false })
})

afterEach(async () => {
  await cleanup()
  jest.restoreAllMocks()
})

describe('recent searches', () => {
  it('keeps the newest ten, each once whatever its letter case, and saves them', async () => {
    for (let i = 1; i <= 11; i++) await store().add(`search ${i}`)
    await store().add('  SEARCH 5 ')

    const expected = ['SEARCH 5', 'search 11', 'search 10', 'search 9', 'search 8', 'search 7', 'search 6', 'search 4', 'search 3', 'search 2']
    expect(store().terms).toEqual(expected)
    expect(await saved()).toEqual(expected)
  })

  it('ignores an empty search', async () => {
    await store().add('   ')
    expect(store().terms).toEqual([])
  })

  it('adds to what an earlier run saved, also when the phone has not read it yet', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify(['كامري']))
    await store().add('لاندكروزر')
    expect(await saved()).toEqual(['لاندكروزر', 'كامري'])
  })

  it('removes one search', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify(['كامري', 'حفار']))
    await store().remove('كامري')
    expect(await saved()).toEqual(['حفار'])
  })

  it.each(['not json', '{"a":1}', '[1,null]'])('starts empty when the saved list is broken: %s', async (raw) => {
    await AsyncStorage.setItem(KEY, raw)
    await store().hydrate()
    expect(store().terms).toEqual([])
  })

  it('does not bring the list back when it is cleared while the phone reads it', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify(['كامري']))
    const reading = store().hydrate()
    await store().clear()
    await reading
    expect(store().terms).toEqual([])
  })

  it('says so when the phone could not delete the saved list', async () => {
    jest.spyOn(AsyncStorage, 'removeItem').mockRejectedValueOnce(new Error('disk'))
    await expect(store().clear()).rejects.toThrow('disk')
  })

  it('empties the open search tab when another screen clears, and the next search saves alone', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify(['كامري']))
    const searchTab = await renderHook(() => useSearchHistory())
    await act(async () => undefined)
    expect(searchTab.result.current.history).toEqual(['كامري'])

    await act(async () => {
      await store().clear()
    })
    expect(searchTab.result.current.history).toEqual([])

    await act(async () => {
      await searchTab.result.current.addSearch('حفار')
    })
    expect(await saved()).toEqual(['حفار'])
  })
})
