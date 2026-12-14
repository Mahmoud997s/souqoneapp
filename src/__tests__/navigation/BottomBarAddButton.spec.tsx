import React from 'react';
import { StyleSheet } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import { BottomBarAddButton } from '../../components/navigation/BottomBarAddButton';
import { UnifiedBottomBar, type BottomBarTabItem } from '../../components/navigation/UnifiedBottomBar';
import { CustomTabBar } from '../../../app/(tabs)/_layout';
import { Colors } from '../../constants/colors';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('expo-router', () => require('../helpers/mockExpoRouter').createExpoRouterMock({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  Tabs: Object.assign(() => null, { Screen: () => null }),
}));

jest.mock('../../store/authStore', () => ({
  useAuthStore: () => ({ isLoggedIn: true }),
}));

const SECTION_TABS: BottomBarTabItem[] = [
  { id: 'home', label: 'الرئيسية', icon: 'home', iconOutline: 'home-outline' },
  { id: 'post', isPost: true },
  { id: 'chat', label: 'الرسائل', icon: 'chatbubble', iconOutline: 'chatbubble-outline' },
];

function makeHomeTabBarProps() {
  const routes = [
    { key: 'index-1', name: 'index' },
    { key: 'search-2', name: 'search' },
    { key: 'post-3', name: 'post' },
    { key: 'chat-4', name: 'chat' },
    { key: 'profile-5', name: 'profile' },
  ];
  const descriptors: Record<string, { options: Record<string, unknown> }> = {};
  for (const r of routes) {
    descriptors[r.key] = { options: {} };
  }
  return {
    state: { index: 0, routes },
    descriptors,
    navigation: { emit: jest.fn(() => ({ defaultPrevented: false })), navigate: jest.fn() },
  } as unknown as Parameters<typeof CustomTabBar>[0];
}

describe('BottomBarAddButton: one marble add button for every bottom bar (prototype Dec 14)', () => {
  it('the main tabs and the section bars both render it: a 42 marble circle with its glass edge, a white plus and its label', async () => {
    const home = await render(<CustomTabBar {...makeHomeTabBarProps()} />);
    const section = await render(
      <UnifiedBottomBar tabs={SECTION_TABS} activeTab="home" onTabPress={jest.fn()} onPostPress={jest.fn()} />,
    );
    for (const [r, id] of [
      [home, 'tab-post-fab'],
      [section, 'section-bottom-bar-add-button'],
    ] as const) {
      const marble = StyleSheet.flatten(r.getByTestId(`${id}-marble`).props.style);
      expect(marble.width).toBe(42);
      expect(marble.borderRadius).toBe(21);
      expect(r.getByTestId(`${id}-marble-edge`)).toBeTruthy();
      expect(r.getByTestId(id).props.accessibilityLabel).toBe('أضف إعلان');
      expect(r.getAllByText('أضف إعلان').length).toBeGreaterThan(0);
    }
  });

  it('calls onPress once when pressed', async () => {
    const onPress = jest.fn();
    const r = await render(<BottomBarAddButton onPress={onPress} testID="add" label="أضف إعلان" />);
    fireEvent.press(r.getByTestId('add'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(StyleSheet.flatten(r.getByText('أضف إعلان').props.style).color).toBe(Colors.primary);
  });
});
