import React from 'react';
import { UnifiedBottomBar } from '../navigation/UnifiedBottomBar';
import { useJobsBottomBar } from '../navigation/useDepartmentBottomBar';

export const JobsBottomBar = () => {
  const {
    tabs,
    activeTab,
    handleTabPress,
    handlePostPress,
    scrollAware,
  } = useJobsBottomBar();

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
