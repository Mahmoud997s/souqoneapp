import React from 'react'
import { Keyboard, StyleSheet } from 'react-native'
import { render, fireEvent, act, cleanup } from '@testing-library/react-native'
import { SearchScreen, RESET_SEARCH_CONFIRM } from '../../screens/search/SearchScreen'
import {
  SearchAutocompleteList,
  AUTOCOMPLETE_LOADING_LABEL,
  AUTOCOMPLETE_ROW_MIN_HEIGHT,
} from '../../screens/search/components/SearchAutocompleteList'
import { toastService, type DecisionConfig } from '../../store/toastStore'

/**
 * D-451 §3 (replaces D-448 a-h) + keyboard + loading row, and §5 reset confirmation.
 * useSearchLogic is mocked: it keeps returning the SAME suggestions after a pick, which is
 * exactly the device bug (the list came back because the hook still had suggestions).
 */

const mockNav: { q?: string } = {}
const mockHook = {
  suggestions: ['سرير أطفال', 'سرفيس'] as string[],
  isFetching: false,
  isError: false,
  hasActiveCriteria: false,
  submitSearch: jest.fn(),
  clearQuery: jest.fn(),
  clearAllFilters: jest.fn(),
}

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), navigate: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ ...mockNav }),
}))

jest.mock('../../hooks/useSearchLogic', () => {
  const ReactLib = require('react')
  return {
    useSearchLogic: () => {
      const [query, setQuery] = ReactLib.useState('')
      ReactLib.useEffect(() => {
        if (typeof mockNav.q === 'string') setQuery(mockNav.q)
      }, [mockNav.q])
      return {
        query,
        setQuery,
        category: 'all',
        setCategory: jest.fn(),
        sortBy: 'newest',
        setSortBy: jest.fn(),
        activeChips: [],
        activeFiltersCount: 0,
        hasActiveCriteria: mockHook.hasActiveCriteria,
        autocompleteSuggestions: mockHook.suggestions,
        isFetchingAutocomplete: mockHook.isFetching,
        isAutocompleteError: mockHook.isError,
        autocompleteError: mockHook.isError ? new Error('boom') : null,
        refetchAutocomplete: jest.fn(),
        isRefetchingAutocomplete: false,
        results: [],
        totalResultsCount: 0,
        isLoading: false,
        isError: false,
        error: null,
        isRefetching: false,
        refetch: jest.fn(),
        fetchNextPage: jest.fn(),
        hasNextPage: false,
        isFetchingNextPage: false,
        searchHistory: ['تويوتا'],
        removeSearch: jest.fn(),
        clearHistory: jest.fn(),
        submitSearch: mockHook.submitSearch,
        clearQuery: () => {
          mockHook.clearQuery()
          setQuery('')
        },
        clearAllFilters: () => {
          mockHook.clearAllFilters()
          setQuery('')
        },
        removeSingleFilter: jest.fn(),
      }
    },
  }
})

jest.mock('../../screens/search/components/SearchHeaderBar', () => ({
  SearchHeaderBar: ({ query, onChangeText, onSubmit, onClear }: {
    query: string
    onChangeText: (t: string) => void
    onSubmit: () => void
    onClear: () => void
  }) => {
    const { View, TextInput, Pressable } = require('react-native')
    return (
      <View>
        <TextInput testID="mock-search-input" value={query} onChangeText={onChangeText} onSubmitEditing={onSubmit} />
        <Pressable testID="mock-search-clear" onPress={onClear} />
      </View>
    )
  },
}))

jest.mock('../../screens/search/components/SearchCategoryTabs', () => ({
  SearchCategoryTabs: () => null,
}))

jest.mock('../../screens/search/components/SearchActiveFiltersBar', () => ({
  SearchActiveFiltersBar: ({ onClearAll }: { onClearAll: () => void }) => {
    const { Pressable } = require('react-native')
    return <Pressable testID="mock-clear-all" onPress={onClearAll} />
  },
}))

jest.mock('../../screens/search/components/SearchInitialState', () => ({
  SearchInitialState: ({ onSelectTerm }: { onSelectTerm: (t: string) => void }) => {
    const { View, Pressable } = require('react-native')
    return (
      <View>
        <Pressable testID="mock-history-term" onPress={() => onSelectTerm('تويوتا')} />
        <Pressable testID="mock-trending-term" onPress={() => onSelectTerm('لكزس LX')} />
      </View>
    )
  },
}))

jest.mock('../../screens/search/components/SearchEmptyState', () => ({
  SearchEmptyState: ({ onClearFilters }: { onClearFilters: () => void }) => {
    const { Pressable } = require('react-native')
    return <Pressable testID="mock-empty-reset" onPress={onClearFilters} />
  },
}))

jest.mock('../../screens/search/components/SearchCardDispatcher', () => ({
  SearchCardDispatcher: () => null,
}))

const LIST_TEST_ID = 'search-autocomplete-row'

async function renderScreen() {
  const utils = await render(<SearchScreen />)
  const type = async (text: string) => {
    await act(async () => {
      fireEvent.changeText(utils.getByTestId('mock-search-input'), text)
    })
  }
  const listShown = () => utils.queryAllByTestId(LIST_TEST_ID).length > 0
  return { ...utils, type, listShown }
}

describe('Search suggestions behaviour (D-451 §3, D-448 a-h)', () => {
  let dismissSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    delete mockNav.q
    mockHook.suggestions = ['سرير أطفال', 'سرفيس']
    mockHook.isFetching = false
    mockHook.isError = false
    mockHook.hasActiveCriteria = false
    dismissSpy = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {})
  })

  afterEach(() => {
    dismissSpy.mockRestore()
    cleanup()
  })

  it('(a) typing 2+ chars with suggestions shows the list', async () => {
    const { type, listShown } = await renderScreen()
    await type('س')
    expect(listShown()).toBe(false)
    await type('سر')
    expect(listShown()).toBe(true)
  })

  it('(b) picking a suggestion hides the list although the hook still returns suggestions, and hides the keyboard', async () => {
    const { type, listShown, getAllByTestId } = await renderScreen()
    await type('سر')
    await act(async () => {
      fireEvent.press(getAllByTestId(LIST_TEST_ID)[0])
    })
    expect(mockHook.submitSearch).toHaveBeenCalledWith('سرير أطفال')
    expect(listShown()).toBe(false)
    expect(dismissSpy).toHaveBeenCalled()
  })

  it('(c) editing the text after a pick shows the list again', async () => {
    const { type, listShown, getAllByTestId } = await renderScreen()
    await type('سر')
    await act(async () => {
      fireEvent.press(getAllByTestId(LIST_TEST_ID)[0])
    })
    expect(listShown()).toBe(false)
    await type('سرير أطفال ص')
    expect(listShown()).toBe(true)
  })

  it('(d) keyboard submit hides the list and the keyboard', async () => {
    const { type, listShown, getByTestId } = await renderScreen()
    await type('سر')
    await act(async () => {
      fireEvent(getByTestId('mock-search-input'), 'submitEditing')
    })
    expect(mockHook.submitSearch).toHaveBeenCalled()
    expect(listShown()).toBe(false)
    expect(dismissSpy).toHaveBeenCalled()
  })

  it('(e) picking a history or trending term does not show the list', async () => {
    const { listShown, getByTestId } = await renderScreen()
    await act(async () => {
      fireEvent.press(getByTestId('mock-history-term'))
    })
    expect(mockHook.submitSearch).toHaveBeenCalledWith('تويوتا')
    expect(listShown()).toBe(false)
    await act(async () => {
      fireEvent.press(getByTestId('mock-trending-term'))
    })
    expect(mockHook.submitSearch).toHaveBeenCalledWith('لكزس LX')
    expect(listShown()).toBe(false)
  })

  it('(f) clearing the query hides the list', async () => {
    const { type, listShown, getByTestId } = await renderScreen()
    await type('سر')
    expect(listShown()).toBe(true)
    await act(async () => {
      fireEvent.press(getByTestId('mock-search-clear'))
    })
    expect(mockHook.clearQuery).toHaveBeenCalled()
    expect(listShown()).toBe(false)
  })

  it('(g) the error row follows the same rule', async () => {
    mockHook.suggestions = []
    mockHook.isError = true
    const { type, queryByTestId, getByTestId } = await renderScreen()
    await type('سر')
    expect(queryByTestId('search-autocomplete-error')).toBeTruthy()
    await act(async () => {
      fireEvent(getByTestId('mock-search-input'), 'submitEditing')
    })
    expect(queryByTestId('search-autocomplete-error')).toBeNull()
  })

  it('(h) a nav `q` param does not reopen the list', async () => {
    const utils = await renderScreen()
    await utils.type('سر')
    await act(async () => {
      fireEvent.press(utils.getAllByTestId(LIST_TEST_ID)[0])
    })
    expect(utils.listShown()).toBe(false)
    mockNav.q = 'سرفيس'
    await act(async () => {
      utils.rerender(<SearchScreen />)
    })
    expect((utils.getByTestId('mock-search-input').props as { value: string }).value).toBe('سرفيس')
    expect(utils.listShown()).toBe(false)
  })

  it('a nav `q` param on first open does not open the list', async () => {
    mockNav.q = 'سرير'
    const { listShown } = await renderScreen()
    expect(listShown()).toBe(false)
  })

  it('shows the loading row «جاري البحث عن اقتراحات...» while fetching with no cached suggestions', async () => {
    mockHook.suggestions = []
    mockHook.isFetching = true
    const { type, getByTestId, getByText } = await renderScreen()
    await type('سر')
    expect(getByTestId('search-autocomplete-loading')).toBeTruthy()
    expect(getByText(AUTOCOMPLETE_LOADING_LABEL)).toBeTruthy()
  })
})

describe('SearchAutocompleteList styles (D-451 §3)', () => {
  afterEach(() => cleanup())

  it('suggestion text has no textAlign right, uses writingDirection rtl, size 14, row >= 48', async () => {
    const { getAllByTestId } = await render(
      <SearchAutocompleteList suggestions={['Seat Leon 2025- For Rent', 'سرير']} onSelectSuggestion={jest.fn()} />
    )
    const text = StyleSheet.flatten(getAllByTestId('search-autocomplete-text')[0].props.style)
    expect(text.textAlign).toBeUndefined()
    expect(text.writingDirection).toBe('rtl')
    expect(text.fontSize).toBe(14)
    const row = StyleSheet.flatten(getAllByTestId('search-autocomplete-row')[0].props.style)
    expect(row.minHeight).toBeGreaterThanOrEqual(48)
    expect(AUTOCOMPLETE_ROW_MIN_HEIGHT).toBe(48)
  })

  it('loading row is 48 high and shows a spinner', async () => {
    const { getByTestId } = await render(
      <SearchAutocompleteList suggestions={[]} onSelectSuggestion={jest.fn()} isLoading />
    )
    expect(getByTestId('search-autocomplete-loading')).toBeTruthy()
    expect(StyleSheet.flatten(getByTestId('search-autocomplete-loading-row').props.style).height).toBe(48)
    expect(getByTestId('search-autocomplete-loading-spinner')).toBeTruthy()
  })

  it('error row text styles are unchanged (left + rtl)', async () => {
    const { toJSON } = await render(
      <SearchAutocompleteList suggestions={[]} onSelectSuggestion={jest.fn()} isError error={new Error('x')} />
    )
    type JsonNode = { type: string; props: { style?: unknown }; children: (JsonNode | string)[] | null }
    const texts: JsonNode[] = []
    const walk = (node: JsonNode | string | null) => {
      if (!node || typeof node === 'string') return
      if (node.type === 'Text') texts.push(node)
      node.children?.forEach(walk)
    }
    walk(toJSON() as JsonNode)
    const titleAndSubtitle = texts
      .map((t) => StyleSheet.flatten(t.props.style as object) as { fontSize?: number; textAlign?: string; writingDirection?: string })
      .filter((st) => st.fontSize === 13 || st.fontSize === 11.5)
    expect(titleAndSubtitle).toHaveLength(2)
    titleAndSubtitle.forEach((st) => {
      expect(st.textAlign).toBe('left')
      expect(st.writingDirection).toBe('rtl')
    })
  })
})

describe('Reset confirmation (D-451 §5)', () => {
  let confirmSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    delete mockNav.q
    mockHook.suggestions = []
    mockHook.hasActiveCriteria = true
    confirmSpy = jest.spyOn(toastService, 'confirm').mockImplementation(() => {})
  })

  afterEach(() => {
    confirmSpy.mockRestore()
    cleanup()
  })

  function lastConfig(): DecisionConfig {
    return confirmSpy.mock.calls[confirmSpy.mock.calls.length - 1][0] as DecisionConfig
  }

  it('empty-state reset asks first with the approved copy and does not reset without confirm', async () => {
    const { getByTestId } = await render(<SearchScreen />)
    await act(async () => {
      fireEvent.press(getByTestId('mock-empty-reset'))
    })
    expect(confirmSpy).toHaveBeenCalledTimes(1)
    expect(lastConfig()).toEqual(
      expect.objectContaining({
        title: RESET_SEARCH_CONFIRM.title,
        message: 'سيتم مسح النص والتصنيف وكل الفلاتر المطبقة.',
        confirmLabel: 'مسح',
        cancelLabel: 'إلغاء',
      })
    )
    expect(RESET_SEARCH_CONFIRM.title).toBe('مسح البحث والفلاتر؟')
    expect(mockHook.clearAllFilters).not.toHaveBeenCalled()
  })

  it('cancel keeps the state', async () => {
    const { getByTestId } = await render(<SearchScreen />)
    await act(async () => {
      fireEvent.press(getByTestId('mock-clear-all'))
    })
    await act(async () => {
      lastConfig().onCancel?.()
    })
    expect(mockHook.clearAllFilters).not.toHaveBeenCalled()
  })

  it('confirm resets (clear-all chip bar)', async () => {
    const { getByTestId } = await render(<SearchScreen />)
    await act(async () => {
      fireEvent.press(getByTestId('mock-clear-all'))
    })
    await act(async () => {
      await lastConfig().onConfirm()
    })
    expect(mockHook.clearAllFilters).toHaveBeenCalledTimes(1)
  })
})
