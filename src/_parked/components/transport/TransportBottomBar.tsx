import React from 'react';
import { UnifiedBottomBar } from '../navigation/UnifiedBottomBar';
import { useTransportBottomBar } from '../navigation/useDepartmentBottomBar';

export const TransportBottomBar = () => {
  const {
    tabs,
    activeTab,
    handleTabPress,
    handlePostPress,
    scrollAware,
  } = useTransportBottomBar();

  return (
    <UnifiedBottomBar
      tabs={tabs}
      activeTab={activeTab}
      onTabPress={handleTabPress}
      onPostPress={handlePostPress}
      scrollAware={scrollAware}
    />
  );
};
