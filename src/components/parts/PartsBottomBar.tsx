import React from 'react';
import { UnifiedBottomBar } from '../navigation/UnifiedBottomBar';
import { type GlassSupport } from '../navigation/glassSupport';
import { usePartsBottomBar } from '../navigation/useDepartmentBottomBar';

export const PartsBottomBar = ({ glassSupport }: { glassSupport?: GlassSupport }) => {
  const {
    tabs,
    activeTab,
    handleTabPress,
    handlePostPress,
    scrollAware,
  } = usePartsBottomBar();

  return (
    <UnifiedBottomBar
      tabs={tabs}
      activeTab={activeTab}
      onTabPress={handleTabPress}
      onPostPress={handlePostPress}
      scrollAware={scrollAware}
      glassSupport={glassSupport}
    />
  );
};
