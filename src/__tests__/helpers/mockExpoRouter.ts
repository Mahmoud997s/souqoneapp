type RouterFunction = (...args: unknown[]) => void

type ExpoRouterMock = {
  [key: string]: unknown
  router: {
    push: jest.MockedFunction<RouterFunction>
    replace: jest.MockedFunction<RouterFunction>
    back: jest.MockedFunction<RouterFunction>
    canGoBack: jest.MockedFunction<() => boolean>
    setParams: jest.MockedFunction<(params: Record<string, string>) => void>
    navigate: jest.MockedFunction<RouterFunction>
    dismiss: jest.MockedFunction<RouterFunction>
    dismissTo: jest.MockedFunction<RouterFunction>
  }
}

export function createExpoRouterMock(overrides: Record<string, unknown> = {}): ExpoRouterMock {
  const router: ExpoRouterMock['router'] = {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
    setParams: jest.fn(),
    navigate: jest.fn(),
    dismiss: jest.fn(),
    dismissTo: jest.fn(),
  }
  const navigation = {
    addListener: jest.fn(() => jest.fn()),
    dispatch: jest.fn(),
    goBack: jest.fn(),
    isFocused: jest.fn(() => true),
    setOptions: jest.fn(),
    navigate: jest.fn(),
    getParent: jest.fn(),
  }
  const Stack = Object.assign(jest.fn(() => null), { Screen: jest.fn(() => null) })
  const Tabs = Object.assign(jest.fn(() => null), { Screen: jest.fn(() => null) })

  const mock: ExpoRouterMock = {
    router,
    useRouter: jest.fn(() => mock.router),
    usePathname: jest.fn(() => '/'),
    useGlobalSearchParams: jest.fn(() => ({})),
    useLocalSearchParams: jest.fn(() => ({})),
    useSegments: jest.fn(() => []),
    useNavigation: jest.fn(() => navigation),
    usePreventRemove: jest.fn(() => jest.fn()),
    useFocusEffect: jest.fn(),
    useIsFocused: jest.fn(() => true),
    Link: jest.fn(() => null),
    Stack,
    Tabs,
    ThemeProvider: jest.fn(({ children }: { children?: unknown }) => children),
    DefaultTheme: { colors: {} },
    Redirect: jest.fn(() => null),
    ...overrides,
  } as ExpoRouterMock

  return mock
}
