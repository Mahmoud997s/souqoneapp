import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { queryClient } from '../api/queryClient';
import { authApi } from '../api/auth';
import { usersApi } from '../api/users';
import { useAuthStore } from '../store/authStore';
import { usePartWizardStore } from '../store/partWizardStore';
import { useServiceWizardStore } from '../store/serviceWizardStore';
import { useCarWizardStore } from '../store/carWizardStore';
import { useBusWizardStore } from '../store/busWizardStore';
import { useEquipmentWizardStore } from '../store/equipmentWizardStore';
import { useOperatorWizardStore } from '../store/operatorWizardStore';
import { usePinStore } from '../store/pinStore';
import { useChatMessagesStore } from '../store/chatMessagesStore';
import { useSearchHistoryStore } from '../store/searchHistoryStore';
import { clearAllUserData } from '../services/clearUserData';
import type { User } from '../types/auth.types';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('../services/socket', () => ({
  disconnectSocket: jest.fn(),
}));

jest.mock('../api/users', () => ({
  usersApi: {
    unregisterPushToken: jest.fn().mockResolvedValue({ data: { success: true } }),
  },
}));

jest.mock('../api/auth', () => ({
  authApi: {
    logout: jest.fn().mockResolvedValue({ data: { success: true } }),
    me: jest.fn(),
  },
}));

const LAST_USER_ID_KEY = '@souqone_last_user_id';
const RECENT_SEARCHES_KEY = '@souqone_recent_searches';

const DRAFT_PERSIST_KEYS = [
  'part-wizard-draft',
  'service-wizard-draft',
  'car-wizard-storage',
  'bus-wizard-storage',
  'souqone_equipment_wizard_draft',
  'souqone_operator_wizard_draft',
  'post-draft-storage',
  'pinned-chat-storage',
  'chat-messages-storage',
  RECENT_SEARCHES_KEY,
] as const;

const makeUser = (id: string): User => ({
  id,
  email: `${id}@example.com`,
  username: id,
  role: 'user',
  isVerified: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  deletionScheduledAt: null,
});

async function seedAllLocalDraftsAndHistory() {
  usePartWizardStore.getState().updateFields({ title: 'فلتر زيت تويوتا مسودة خاصة بالحساب' });
  usePartWizardStore.getState().setStep(2);

  useServiceWizardStore.getState().setField('title', 'خدمة صيانة محرك مسودة خاصة بالحساب');
  useServiceWizardStore.getState().goToStep(3);

  useCarWizardStore.getState().updateField('title', 'سيارة للمسودة');
  useBusWizardStore.getState().updateFields({ title: 'حافلة للمسودة' });
  useEquipmentWizardStore.getState().updateFields({ title: 'معدة للمسودة' });
  useOperatorWizardStore.getState().updateFields({ title: 'مشغل للمسودة' });
  if (!usePinStore.getState().isPinned('room-1')) {
    usePinStore.getState().togglePin('room-1');
  }
  useChatMessagesStore.setState({
    messagesByRoom: {
      'room-1': [
        {
          id: 'msg-1',
          senderId: 'user-1',
          content: 'رسالة تجريبية',
          type: 'TEXT',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    },
  });

  // The search tab is open behind the other screens and holds the same list.
  useSearchHistoryStore.setState({ terms: ['كمبريسر مكيف', 'حفار كوماتسو'], hydrated: true });
  await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(['كمبريسر مكيف', 'حفار كوماتسو']));
  await AsyncStorage.setItem('part-wizard-draft', JSON.stringify({ state: { formData: { title: 'مسودة قطع' } } }));
  await AsyncStorage.setItem('service-wizard-draft', JSON.stringify({ state: { formData: { title: 'مسودة خدمة' } } }));
  queryClient.setQueryData(['parts', 'my'], [{ id: 'stale-part-1' }]);
}

function assertAllStoresAndStorageCleared() {
  expect(usePartWizardStore.getState().formData.title).toBe('');
  expect(usePartWizardStore.getState().currentStep).toBe(1);
  expect(useServiceWizardStore.getState().formData.title).toBe('');
  expect(useServiceWizardStore.getState().currentStep).toBe(1);
  expect(useCarWizardStore.getState().formData.title).toBe('');
  expect(useBusWizardStore.getState().formData.title).toBe('');
  expect(useEquipmentWizardStore.getState().formData.title).toBe('');
  expect(useOperatorWizardStore.getState().formData.title).toBe('');
  expect(usePinStore.getState().pinnedIds).toEqual([]);
  expect(useSearchHistoryStore.getState().terms).toEqual([]);
  expect(useChatMessagesStore.getState().messagesByRoom).toEqual({});
  expect(queryClient.getQueryData(['parts', 'my'])).toBeUndefined();
}

describe('Cross-Account Local Drafts & History Isolation (P1-03 / D-321)', () => {
  const secureStoreMap = new Map<string, string>();

  beforeEach(async () => {
    jest.clearAllMocks();
    secureStoreMap.clear();
    await AsyncStorage.clear();
    queryClient.clear();

    (SecureStore.getItemAsync as jest.Mock).mockImplementation((key: string) =>
      Promise.resolve(secureStoreMap.get(key) ?? null)
    );
    (SecureStore.setItemAsync as jest.Mock).mockImplementation((key: string, val: string) => {
      secureStoreMap.set(key, val);
      return Promise.resolve();
    });
    (SecureStore.deleteItemAsync as jest.Mock).mockImplementation((key: string) => {
      secureStoreMap.delete(key);
      return Promise.resolve();
    });

    useAuthStore.setState({ user: null, isLoggedIn: false, isGuest: false, isLoading: false });
  });

  it('clearAllUserData() resets all Zustand stores (including Part & Service) and wipes recent searches + draft AsyncStorage keys', async () => {
    secureStoreMap.set('accessToken', 'token-u1');
    secureStoreMap.set('refreshToken', 'refresh-u1');
    await seedAllLocalDraftsAndHistory();

    await clearAllUserData();

    expect(usersApi.unregisterPushToken).toHaveBeenCalledTimes(1);
    expect(secureStoreMap.has('accessToken')).toBe(false);
    expect(secureStoreMap.has('refreshToken')).toBe(false);

    assertAllStoresAndStorageCleared();

    for (const key of DRAFT_PERSIST_KEYS) {
      expect(await AsyncStorage.getItem(key)).toBeNull();
    }
  });

  const signIn = (id: string) => useAuthStore.getState().setAuth(makeUser(id), `access-${id}`, `refresh-${id}`);

  /** user-1 leaves drafts, one of them waiting behind an edit, and then the session runs out. */
  async function expireWithDrafts() {
    await signIn('user-1');
    await seedAllLocalDraftsAndHistory();
    useServiceWizardStore.getState().setEditMode('srv-9', { title: 'إعلان منشور' });
    await useAuthStore.getState().logout({ keepDrafts: true });
  }

  it('an expired session keeps the half written ads and forgets the rest', async () => {
    await expireWithDrafts();

    await signIn('user-1');

    useServiceWizardStore.getState().endEdit();
    expect(useBusWizardStore.getState().formData.title).toBe('حافلة للمسودة');
    expect(useCarWizardStore.getState().formData.title).toBe('سيارة للمسودة');
    expect(useOperatorWizardStore.getState().formData.title).toBe('مشغل للمسودة');
    expect(usePartWizardStore.getState().formData.title).toBe('فلتر زيت تويوتا مسودة خاصة بالحساب');
    expect(useServiceWizardStore.getState().formData.title).toBe('خدمة صيانة محرك مسودة خاصة بالحساب');
    expect(await AsyncStorage.getItem('part-wizard-draft')).not.toBeNull();
    expect(useSearchHistoryStore.getState().terms).toEqual([]);
    expect(useChatMessagesStore.getState().messagesByRoom).toEqual({});
  });

  it('another account signing in after an expired session finds none of the drafts', async () => {
    await expireWithDrafts();

    await signIn('user-2');

    useServiceWizardStore.getState().endEdit();
    assertAllStoresAndStorageCleared();
    for (const key of DRAFT_PERSIST_KEYS) {
      expect(await AsyncStorage.getItem(key)).toBeNull();
    }
  });

  it('keeps no draft past a session whose owner was never written down', async () => {
    // A session restored from the cache, on an install that has no last user id yet.
    await seedAllLocalDraftsAndHistory();
    useAuthStore.setState({ user: makeUser('user-1'), isLoggedIn: true });

    await useAuthStore.getState().logout({ keepDrafts: true });
    await signIn('user-2');

    assertAllStoresAndStorageCleared();
  });

  it('keeps no draft past a session with no known owner at all', async () => {
    await seedAllLocalDraftsAndHistory();

    await useAuthStore.getState().logout({ keepDrafts: true });

    assertAllStoresAndStorageCleared();
  });

  it('signing out during an edit forgets the waiting draft too', async () => {
    await seedAllLocalDraftsAndHistory();
    useServiceWizardStore.getState().setEditMode('srv-9', { title: 'إعلان منشور' });

    await clearAllUserData();

    useServiceWizardStore.getState().endEdit();
    expect(useServiceWizardStore.getState().formData.title).toBe('');
    expect(useServiceWizardStore.getState().asideDraft).toBeNull();
  });

  it('setAuth() switching from user-1 to user-2 wipes leaked drafts & search history WITHOUT deleting user-2 new tokens', async () => {
    await useAuthStore.getState().setAuth(makeUser('user-1'), 'access-u1', 'refresh-u1');
    expect(await AsyncStorage.getItem(LAST_USER_ID_KEY)).toBe('user-1');

    // Simulate leftover persisted drafts/history (e.g. partial cleanup or pre-fix logout) before switching to user-2
    await seedAllLocalDraftsAndHistory();

    await useAuthStore.getState().setAuth(makeUser('user-2'), 'access-u2', 'refresh-u2');

    // New user-2 tokens MUST remain intact in SecureStore!
    expect(secureStoreMap.get('accessToken')).toBe('access-u2');
    expect(secureStoreMap.get('refreshToken')).toBe('refresh-u2');
    expect(useAuthStore.getState().user?.id).toBe('user-2');
    expect(useAuthStore.getState().isLoggedIn).toBe(true);
    expect(await AsyncStorage.getItem(LAST_USER_ID_KEY)).toBe('user-2');

    // Drafts & recent search history from user-1 MUST be cleared
    assertAllStoresAndStorageCleared();
    for (const key of DRAFT_PERSIST_KEYS) {
      expect(await AsyncStorage.getItem(key)).toBeNull();
    }
  });

  it('setAuth() logging back into the SAME user-1 preserves local drafts & recent searches', async () => {
    await useAuthStore.getState().setAuth(makeUser('user-1'), 'access-u1', 'refresh-u1');
    await seedAllLocalDraftsAndHistory();

    await useAuthStore.getState().setAuth(makeUser('user-1'), 'access-u1-refreshed', 'refresh-u1-refreshed');

    expect(secureStoreMap.get('accessToken')).toBe('access-u1-refreshed');
    expect(secureStoreMap.get('refreshToken')).toBe('refresh-u1-refreshed');
    expect(usePartWizardStore.getState().formData.title).toBe('فلتر زيت تويوتا مسودة خاصة بالحساب');
    expect(useServiceWizardStore.getState().formData.title).toBe('خدمة صيانة محرك مسودة خاصة بالحساب');
    expect(await AsyncStorage.getItem(RECENT_SEARCHES_KEY)).toBe(
      JSON.stringify(['كمبريسر مكيف', 'حفار كوماتسو'])
    );
  });

  it('initialize() clears stale local drafts if stored @souqone_last_user_id belongs to a different user', async () => {
    secureStoreMap.set('accessToken', 'token-u2');
    await AsyncStorage.setItem(LAST_USER_ID_KEY, 'user-1');
    await seedAllLocalDraftsAndHistory();
    (authApi.me as jest.Mock).mockResolvedValue({ data: { user: makeUser('user-2') } });

    await useAuthStore.getState().initialize();

    expect(useAuthStore.getState().user?.id).toBe('user-2');
    expect(await AsyncStorage.getItem(LAST_USER_ID_KEY)).toBe('user-2');
    expect(secureStoreMap.get('accessToken')).toBe('token-u2');
    assertAllStoresAndStorageCleared();
    expect(await AsyncStorage.getItem(RECENT_SEARCHES_KEY)).toBeNull();
  });
});
