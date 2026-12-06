import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { authApi } from '../../api/auth';
import { clearLocalUserDraftsAndHistory, clearAllUserData } from '../../utils/clearUserData';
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

jest.mock('../../utils/clearUserData', () => ({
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
