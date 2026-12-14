import React, { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBarTokens } from '../../constants/bottomBarTokens';
import { BottomBarAddButton } from './BottomBarAddButton';
import { GlassBottomBarShell } from './GlassBottomBarShell';
import { type GlassSupport } from './glassSupport';
import { BottomBarBadge, BottomBarIcon, BottomBarRow, BottomBarTab, type IconFamily } from './BottomBarTab';
import { useTabDragSelect } from '../../hooks/useTabDragSelect';

export type { IconFamily } from './BottomBarTab';

export const UNIFIED_BOTTOM_BAR_HEIGHT = BottomBarTokens.expandedHeight;

const ADD_LABEL = 'أضف إعلان';

export interface BottomBarTabItem {
  id: string;
  label?: string;
  icon?: string;
  iconOutline?: string;
  family?: IconFamily;
  isPost?: boolean;
  onPress?: () => void;
  badgeCount?: number;
}

export interface UnifiedBottomBarProps {
  tabs: BottomBarTabItem[];
  activeTab: string;
  onTabPress: (tab: BottomBarTabItem) => void;
  onPostPress: () => void;
  scrollAware?: boolean;
  glassSupport?: GlassSupport;
}

/**
 * The section pages' bottom bar: the same bar as the main tabs (the shared tab,
 * add button and shell), with its own tabs and a finger dragged along it
 * selecting the tab under it.
 */
export function UnifiedBottomBar({
  tabs,
  activeTab,
  onTabPress,
  onPostPress,
  scrollAware = true,
  glassSupport,
}: UnifiedBottomBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 12);

  const { panHandlers, draggingTabId, onBarLayout } = useTabDragSelect({
    tabs,
    onTabPress,
    onPostPress,
  });

  const effectiveActiveTab = draggingTabId ?? activeTab;

  // Active tab item for collapsed state icon & badge
  const activeTabItem = useMemo(() => {
    return tabs.find((t) => t.id === effectiveActiveTab) ?? tabs[0];
  }, [tabs, effectiveActiveTab]);

  const collapsedIcon = activeTabItem ? (
    <BottomBarIcon
      family={activeTabItem.family}
      name={activeTabItem.icon || activeTabItem.iconOutline || 'ellipse'}
      size={BottomBarTokens.collapsedIconSize}
      onMarble
    />
  ) : undefined;

  const collapsedBadge =
    activeTabItem?.badgeCount != null && activeTabItem.badgeCount > 0 ? (
      <BottomBarBadge count={activeTabItem.badgeCount} testID="section-collapsed-badge" />
    ) : undefined;

  return (
    <GlassBottomBarShell
      bottomPad={bottomPad}
      collapsedIcon={collapsedIcon}
      badge={collapsedBadge}
      scrollAware={scrollAware}
      support={glassSupport}
      testID="unified-bottom-bar"
    >
      <BottomBarRow onLayout={onBarLayout} {...panHandlers}>
        {tabs.map((tab) => {
          if (tab.isPost) {
            return (
              <BottomBarAddButton
                key={tab.id}
                onPress={onPostPress}
                hovered={effectiveActiveTab === tab.id}
                testID="section-bottom-bar-add-button"
                label={ADD_LABEL}
              />
            );
          }
          return (
            <BottomBarTab
              key={tab.id}
              testID={`section-tab-${tab.id}`}
              label={tab.label}
              icon={tab.icon || tab.iconOutline || 'ellipse'}
              iconOutline={tab.iconOutline || tab.icon || 'ellipse-outline'}
              family={tab.family}
              focused={effectiveActiveTab === tab.id}
              onPress={() => onTabPress(tab)}
              badgeCount={tab.badgeCount}
            />
          );
        })}
      </BottomBarRow>
    </GlassBottomBarShell>
  );
}
