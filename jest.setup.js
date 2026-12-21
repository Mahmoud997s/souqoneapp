jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js')
);

jest.mock('react-native-safe-area-context', () => {
  const mock = require('react-native-safe-area-context/jest/mock');
  return mock.default ?? mock;
});

globalThis.__workletsModuleProxy = new Proxy({}, {
  get: () => () => ({}),
});

require('react-native-gesture-handler/jestSetup');

// RNGH 3's GestureDetector requires a native GestureHandlerRootView above it, which Jest does not have.
// Gestures cannot be driven in Jest anyway, so the detector renders its children only.
jest.mock('react-native-gesture-handler', () => {
  const actual = jest.requireActual('react-native-gesture-handler');
  return {
    ...actual,
    GestureDetector: ({ children }) => children,
  };
});

// ReanimatedSwipeable drives native gestures on the UI thread. Render both action slots and the row
// so tests can still find the swipe actions without a native gesture system.
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MockReanimatedSwipeable = React.forwardRef(
    ({ children, renderRightActions, renderLeftActions }, _ref) =>
      React.createElement(
        View,
        null,
        typeof renderLeftActions === 'function' ? renderLeftActions() : null,
        children,
        typeof renderRightActions === 'function' ? renderRightActions() : null
      )
  );
  return {
    __esModule: true,
    default: MockReanimatedSwipeable,
  };
});

require('react-native-worklets/src/mock');

// Jest has no UI runtime; Reanimated 4.7 asks Worklets for it while installing its bindings.
jest.mock('react-native-worklets', () => {
  const worklets = jest.requireActual('react-native-worklets');
  return {
    ...worklets,
    getUIRuntimeHolder: jest.fn(() => undefined),
  };
});

jest.mock('react-native-reanimated', () => {
  const reanimated = require('react-native-reanimated/mock');
  return {
    ...reanimated,
    useReducedMotion: jest.fn(() => false),
    configureReanimatedLogger: jest.fn(),
    ReanimatedLogLevel: {
      log: 0,
      warn: 1,
      error: 2,
    },
  };
});

jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MockMapView = (props) => React.createElement(View, props);
  const MockMarker = (props) => React.createElement(View, props);
  return {
    __esModule: true,
    default: MockMapView,
    Marker: MockMarker,
    PROVIDER_GOOGLE: 'google',
  };
});

jest.mock('expo-apple-authentication', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  signInAsync: jest.fn(),
  AppleAuthenticationScope: {
    FULL_NAME: 0,
    EMAIL: 1,
  },
  AppleAuthenticationButtonType: {
    SIGN_IN: 0,
    CONTINUE: 1,
    SIGN_UP: 2,
  },
  AppleAuthenticationButtonStyle: {
    WHITE: 0,
    WHITE_OUTLINE: 1,
    BLACK: 2,
  },
  AppleAuthenticationButton: 'AppleAuthenticationButton',
}));

jest.mock('expo-crypto', () => {
  const nodeCrypto = require('crypto');
  return {
    randomUUID: jest.fn(() => 'c2b3e8a4-5678-4abc-9def-0123456789ab'),
    digestStringAsync: jest.fn(async (algorithm, str) => {
      return nodeCrypto.createHash('sha256').update(str).digest('hex');
    }),
    CryptoDigestAlgorithm: {
      SHA256: 'SHA-256',
    },
    CryptoDigestEncoding: {
      HEX: 'hex',
      BASE64: 'base64',
    },
  };
});

jest.mock('@ptomasroos/react-native-multi-slider', () => {
  const React = require('react');
  const { View } = require('react-native');
  return function MockMultiSlider(props) {
    return React.createElement(View, { testID: 'mock-multi-slider', ...props });
  };
});





// The brand bar shows its status bar only while its page is focused; a test that renders a page
// outside a navigator (and does not mock expo-router itself) counts as focused.
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useIsFocused: () => true,
}));
