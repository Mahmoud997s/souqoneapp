import React from 'react'
import { View, StyleSheet, LayoutChangeEvent } from 'react-native'
import { Colors } from '../../constants/colors'
import { TopBarTokens } from '../../constants/topBarTokens'
import { BrandBar } from '../navigation/BrandBar'
import { BrandHeaderButton, BrandHeaderTitle } from '../navigation/BrandHeader'
import { BrandSearchField } from '../navigation/BrandSearchField'
import { useGlassSupport } from '../navigation/glassSupport'
import { ChatFilterTabs, type ChatFilterTabType } from './ChatFilterTabs'

export interface ChatListHeaderProps {
  searchText: string
  onSearchChange: (text: string) => void
  unreadCount?: number
  onNotificationsPress: () => void
  activeTab: ChatFilterTabType
  onTabChange: (tab: ChatFilterTabType) => void
  counts?: Partial<Record<ChatFilterTabType, number>>
  onLayout?: (event: LayoutChangeEvent) => void
  testID?: string
}

/**
 * The messages page's header: the brand bar (the home header's folded state)
 * with the title, the search field and the bell in one row, and the filter
 * tabs on the page under it.
 */
export const ChatListHeader: React.FC<ChatListHeaderProps> = ({
  searchText,
  onSearchChange,
  unreadCount = 0,
  onNotificationsPress,
  activeTab,
  onTabChange,
  counts = {},
  onLayout,
  testID = 'chat-list-header',
}) => {
  const glassSupport = useGlassSupport()

  return (
    <View testID={testID} onLayout={onLayout} style={s.container}>
      <BrandBar
        floating={false}
        testID={`${testID}-bar`}
        start={
          <View style={s.titleCol}>
            <BrandHeaderTitle
              title="الرسائل"
              subtitle={unreadCount > 0 ? `${unreadCount} جديدة` : null}
              subtitleTestID="chat-header-unread-label"
            />
          </View>
        }
        center={
          <BrandSearchField
            value={searchText}
            onChangeText={onSearchChange}
            placeholder="ابحث في المحادثات"
            glassSupport={glassSupport}
            testID={`${testID}-search`}
            inputTestID="chat-search-input"
            clearTestID="chat-search-clear"
          />
        }
        end={
          <BrandHeaderButton
            testID="chat-notifications-btn"
            label="الإشعارات"
            icon="notifications-outline"
            glassSupport={glassSupport}
            onPress={onNotificationsPress}
          >
            {unreadCount > 0 ? <View style={s.bellDot} testID="chat-bell-dot" /> : null}
          </BrandHeaderButton>
        }
      />

      <View style={s.tabsRow}>
        <ChatFilterTabs activeTab={activeTab} onTabChange={onTabChange} counts={counts} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    zIndex: 100,
  },
  titleCol: { justifyContent: 'center' },
  bellDot: {
    position: 'absolute',
    top: 7,
    end: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.error,
  },
  tabsRow: {
    backgroundColor: Colors.surface,
    borderBottomWidth: TopBarTokens.borderBottomWidth,
    borderBottomColor: TopBarTokens.borderBottomColor,
  },
})
