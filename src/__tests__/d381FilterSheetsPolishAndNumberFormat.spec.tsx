import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react-native';
import fs from 'fs';
import path from 'path';

import { formatNumberWestern } from '../utils/numberFormat';
import { formatNumberWestern as reExportedFormatNumberWestern } from '../utils/listing-detail/formatters';
import { FilterGlassTokens } from '../constants/filterGlassTokens';
import { Spacing } from '../constants/spacing';
import { Colors } from '../constants/colors';

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ status: 'denied' }),
  getCurrentPositionAsync: jest.fn(),
}));

jest.mock('expo-blur', () => ({
  BlurView: ({ children }: any) => <>{children}</>,
}));

jest.mock('expo-image', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    Image: () => <View testID="mock-expo-image" />,
  };
});

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
}));

const ROOT = path.resolve(__dirname, '../..');
const readRepoFile = (relPath: string) =>
  fs.readFileSync(path.join(ROOT, relPath), 'utf8');

describe('D-381: Filter sheets polish, number formatting, and review row spacing', () => {
  afterEach(() => {
    cleanup();
  });

  describe('Item 4 & 5c: Western thousands separators', () => {
    it('formats numbers with Western commas and preserves re-export compatibility', () => {
      expect(reExportedFormatNumberWestern).toBe(formatNumberWestern);
      expect(formatNumberWestern(17000)).toBe('17,000');
      expect(formatNumberWestern(390000)).toBe('390,000');
      expect(formatNumberWestern(0)).toBe('0');
    });

  });

  describe('Item 5a: Selected segmented tab active state uses primary blue + white text', () => {
    it('keeps the VisualFiltersBase active tab styling at Colors.primary + Colors.white', () => {
      expect(FilterGlassTokens.tab.activeBg).toBe(Colors.primaryStrong);
      expect(FilterGlassTokens.tab.activeTextColor).toBe(Colors.white);

      const visualFiltersSrc = readRepoFile('src/components/ui/VisualFiltersBase.tsx');
      expect(visualFiltersSrc).toContain('FilterGlassTokens.tab.activeBg');
      expect(visualFiltersSrc).toContain('FilterGlassTokens.tab.activeTextColor');
    });
  });

});
