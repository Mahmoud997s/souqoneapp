import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { authApi } from '../../api/auth';
import { clearLocalUserDraftsAndHistory, clearAllUserData } from '../../services/clearUserData';
import { LAST_USER_ID_KEY, useAuthStore } from '../authStore';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

jest.mock('../../api/auth', () => ({
  authApi: {
    me: jest.fn(),
    logout: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('../../services/clearUserData', () => ({
  clearAllUserData: jest.fn().mockResolvedValue(undefined),
  clearLocalUserDraftsAndHistory: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../utils/safeLog', () => ({
  logWarn: jest.fn(),
}));

describe('useAuthStore.initialize behavior matrix (D-465)', () => {
  let secureStore: Record<string, string>;

  beforeEach(() => {
    jest.clearAllMocks();
    secureStore = {};
    (SecureStore.getItemAsync as jest.Mock).mockImplementation((key: string) =>
      Promise.resolve(secureStore[key] ?? null),
    );
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    useAuthStore.setState({
      user: null,
      isLoggedIn: false,
      isGuest: false,
      isLoading: true,
      sessionPendingRevalidate: false,
      activeAuthScreen: null,
    });
  });

  it('(a) no token: stays logged out with isLoading=false and does not call me()', async () => {
    await useAuthStore.getState().initialize();

    const state = useAuthStore.getState();
    expect(authApi.me).not.toHaveBeenCalled();
    expect(state.isLoggedIn).toBe(false);
    expect(state.user).toBeNull();
    expect(state.sessionPendingRevalidate).toBe(false);
    expect(state.isLoading).toBe(false);
  });

  it('(b) token + me() success: sets user & isLoggedIn=true and persists last user id', async () => {
    secureStore.accessToken = 'valid-token';
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('prev-user');
    const mockUser = { id: 'user-1', email: 'u@example.test', username: 'u1', role: 'USER' };
    (authApi.me as jest.Mock).mockResolvedValue({ data: { user: mockUser } });

    await useAuthStore.getState().initialize();

    const state = useAuthStore.getState();
    expect(clearLocalUserDraftsAndHistory).toHaveBeenCalledTimes(1);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(LAST_USER_ID_KEY, 'user-1');
    expect(state.isLoggedIn).toBe(true);
    expect(state.user).toEqual(mockUser);
    expect(state.sessionPendingRevalidate).toBe(false);
    expect(state.isLoading).toBe(false);
  });

  it('(c) token + 401 after refresh failure: interceptor clears token/logs out -> stays logged out without pending flag', async () => {
    secureStore.accessToken = 'expired-token';
    (authApi.me as jest.Mock).mockImplementation(async () => {
      delete secureStore.accessToken;
      await clearAllUserData();
      throw Object.assign(new Error('Unauthorized'), { response: { status: 401 } });
    });

    await useAuthStore.getState().initialize();

    const state = useAuthStore.getState();
    expect(state.isLoggedIn).toBe(false);
    expect(state.user).toBeNull();
    expect(state.sessionPendingRevalidate).toBe(false);
    expect(state.isLoading).toBe(false);
  });

  it('(d) network error / timeout: keeps token, never sets isLoggedIn=true with user=null, exposes sessionPendingRevalidate=true and recovers on retry', async () => {
    secureStore.accessToken = 'valid-token';
    (authApi.me as jest.Mock).mockRejectedValueOnce(new Error('Network Error'));

    await useAuthStore.getState().initialize();

    let state = useAuthStore.getState();
    expect(clearAllUserData).not.toHaveBeenCalled();
    expect(secureStore.accessToken).toBe('valid-token');
    expect(state.isLoggedIn).toBe(false);
    expect(state.user).toBeNull();
    expect(state.sessionPendingRevalidate).toBe(true);
    expect(state.isLoading).toBe(false);

    // Retry succeeds when network recovers
    const mockUser = { id: 'user-1', email: 'u@example.test', username: 'u1', role: 'USER' };
    (authApi.me as jest.Mock).mockResolvedValueOnce({ data: { user: mockUser } });
    await useAuthStore.getState().initialize();

    state = useAuthStore.getState();
    expect(state.isLoggedIn).toBe(true);
    expect(state.user).toEqual(mockUser);
    expect(state.sessionPendingRevalidate).toBe(false);
  });

  it('(e) 5xx server error: keeps token, never sets isLoggedIn=true with user=null, exposes sessionPendingRevalidate=true', async () => {
    secureStore.accessToken = 'valid-token';
    (authApi.me as jest.Mock).mockRejectedValueOnce(
      Object.assign(new Error('Server Error'), { response: { status: 503 } }),
    );

    await useAuthStore.getState().initialize();

    const state = useAuthStore.getState();
    expect(clearAllUserData).not.toHaveBeenCalled();
    expect(secureStore.accessToken).toBe('valid-token');
    expect(state.isLoggedIn).toBe(false);
    expect(state.user).toBeNull();
    expect(state.sessionPendingRevalidate).toBe(true);
    expect(state.isLoading).toBe(false);
  });
});

describe('useAuthStore.revalidateSession behavior matrix (D-465r)', () => {
  let secureStore: Record<string, string>;

  beforeEach(() => {
    jest.clearAllMocks();
    secureStore = {};
    (SecureStore.getItemAsync as jest.Mock).mockImplementation((key: string) =>
      Promise.resolve(secureStore[key] ?? null),
    );
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    useAuthStore.setState({
      user: null,
      isLoggedIn: false,
      isGuest: false,
      isLoading: false,
      sessionPendingRevalidate: false,
      activeAuthScreen: null,
    });
  });

  it('(a) offline start then foreground: restores user, sets isLoggedIn=true, clears sessionPendingRevalidate', async () => {
    secureStore.accessToken = 'valid-token';
    (authApi.me as jest.Mock).mockRejectedValueOnce(new Error('Network Error'));
    await useAuthStore.getState().initialize();
    expect(useAuthStore.getState().sessionPendingRevalidate).toBe(true);

    const mockUser = { id: 'user-1', email: 'u@example.test', username: 'u1', role: 'USER' };
    (authApi.me as jest.Mock).mockResolvedValueOnce({ data: { user: mockUser } });
    await useAuthStore.getState().revalidateSession();

    const state = useAuthStore.getState();
    expect(authApi.me).toHaveBeenCalledTimes(2);
    expect(state.isLoggedIn).toBe(true);
    expect(state.user).toEqual(mockUser);
    expect(state.sessionPendingRevalidate).toBe(false);
  });

  it('(b) still offline on foreground: keeps sessionPendingRevalidate=true and token without crashing', async () => {
    secureStore.accessToken = 'valid-token';
    useAuthStore.setState({ sessionPendingRevalidate: true });
    (authApi.me as jest.Mock).mockRejectedValueOnce(new Error('Network Error'));

    await expect(useAuthStore.getState().revalidateSession()).resolves.toBeUndefined();

    const state = useAuthStore.getState();
    expect(secureStore.accessToken).toBe('valid-token');
    expect(state.isLoggedIn).toBe(false);
    expect(state.user).toBeNull();
    expect(state.sessionPendingRevalidate).toBe(true);
  });

  it('(c) 401 after refresh failure: interceptor clears token and revalidateSession clears sessionPendingRevalidate', async () => {
    secureStore.accessToken = 'expired-token';
    useAuthStore.setState({ sessionPendingRevalidate: true });
    (authApi.me as jest.Mock).mockImplementationOnce(async () => {
      delete secureStore.accessToken;
      await clearAllUserData();
      throw Object.assign(new Error('Unauthorized'), { response: { status: 401 } });
    });

    await useAuthStore.getState().revalidateSession();

    const state = useAuthStore.getState();
    expect(state.isLoggedIn).toBe(false);
    expect(state.user).toBeNull();
    expect(state.sessionPendingRevalidate).toBe(false);
  });

  it('(d) concurrent calls: guards in-flight request so authApi.me() is called only once', async () => {
    secureStore.accessToken = 'valid-token';
    useAuthStore.setState({ sessionPendingRevalidate: true });
    const mockUser = { id: 'user-1', email: 'u@example.test', username: 'u1', role: 'USER' };
    let resolveMe!: (val: unknown) => void;
    (authApi.me as jest.Mock).mockImplementationOnce(
      () => new Promise((resolve) => { resolveMe = resolve; }),
    );

    const p1 = useAuthStore.getState().revalidateSession();
    const p2 = useAuthStore.getState().revalidateSession();
    // Yield microtasks so SecureStore.getItemAsync resolves and authApi.me() is invoked
    await Promise.resolve();
    await Promise.resolve();
    resolveMe({ data: { user: mockUser } });
    await Promise.all([p1, p2]);

    expect(authApi.me).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().isLoggedIn).toBe(true);
    expect(useAuthStore.getState().sessionPendingRevalidate).toBe(false);
  });

  it('(e) sessionPendingRevalidate=false: does not call authApi.me()', async () => {
    secureStore.accessToken = 'valid-token';
    useAuthStore.setState({ sessionPendingRevalidate: false });

    await useAuthStore.getState().revalidateSession();

    expect(authApi.me).not.toHaveBeenCalled();
  });
});
