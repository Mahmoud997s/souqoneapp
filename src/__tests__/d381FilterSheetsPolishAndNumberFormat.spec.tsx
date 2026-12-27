import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react-native';
import fs from 'fs';
import path from 'path';

import {
  FilterBottomSheetLayout,
  FILTER_SHEET_DEFAULT_TITLE,
  getFilterSheetApplyState,
} from '../components/ui/FilterBottomSheetLayout';
import { formatNumberWestern } from '../utils/numberFormat';
import { formatNumberWestern as reExportedFormatNumberWestern } from '../utils/listing-detail/formatters';
import { WIZARD_REVIEW_ROW_STYLES } from '../components/ui/WizardReviewCard';
import { ServiceStep6Review } from '../components/services/wizard/ServiceStep6Review';
import { defaultServiceFormData } from '../store/serviceWizardStore';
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

  describe('Item 3 & 5b: Unified filter sheet title, centered header, and disabled-at-zero button', () => {
    it('exports unified default title and computes apply button state correctly', () => {
      expect(FILTER_SHEET_DEFAULT_TITLE).toBe('تصفية النتائج');
      expect(getFilterSheetApplyState(0)).toEqual({
        label: 'عرض 0 نتيجة',
        disabled: true,
      });
      expect(getFilterSheetApplyState(1500)).toEqual({
        label: 'عرض 1,500 نتيجة',
        disabled: false,
      });
      expect(getFilterSheetApplyState(undefined)).toEqual({
        label: 'تطبيق الفلتر',
        disabled: false,
      });
    });

    it('disables the apply button when resultsCount === 0 and blocks onApply', async () => {
      const onApply = jest.fn();
      await render(
        <FilterBottomSheetLayout
          visible
          onClose={jest.fn()}
          title={FILTER_SHEET_DEFAULT_TITLE}
          hasActiveFilters={false}
          onClear={jest.fn()}
          onApply={onApply}
          resultsCount={0}
        >
          <React.Fragment />
        </FilterBottomSheetLayout>
      );

      const applyBtn = screen.getByTestId('filter-sheet-apply-btn');
      expect(applyBtn.props.accessibilityState).toEqual({ disabled: true });
      await act(async () => {
        fireEvent.press(applyBtn);
      });
      expect(onApply).not.toHaveBeenCalled();

      const titleNode = screen.getByTestId('filter-sheet-title');
      const flatTitleStyle = StyleSheet.flatten(titleNode.props.style);
      expect(flatTitleStyle.textAlign).toBe('center');
      expect(flatTitleStyle.flex).toBe(1);
    });

    it('enables the apply button when resultsCount > 0 and calls onApply', async () => {
      const onApply = jest.fn();
      await render(
        <FilterBottomSheetLayout
          visible
          onClose={jest.fn()}
          title={FILTER_SHEET_DEFAULT_TITLE}
          hasActiveFilters={false}
          onClear={jest.fn()}
          onApply={onApply}
          resultsCount={12}
        >
          <React.Fragment />
        </FilterBottomSheetLayout>
      );

      const applyBtn = screen.getByTestId('filter-sheet-apply-btn');
      expect(applyBtn.props.accessibilityState).toEqual({ disabled: false });
      await act(async () => {
        fireEvent.press(applyBtn);
      });
      expect(onApply).toHaveBeenCalledTimes(1);
    });

    it('uses symmetric headerSide widths in FilterBottomSheetLayout ', () => {
      const layoutSrc = readRepoFile('src/components/ui/FilterBottomSheetLayout.tsx');
      expect(layoutSrc).toContain('headerSide');
      expect(layoutSrc).toMatch(/headerSide:\s*\{[\s\S]*?width:\s*80/);
    });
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

  describe('Item 6: Services review row spacing and shared WIZARD_REVIEW_ROW_STYLES', () => {
    it('defines non-zero gap, flex-start alignment, non-shrinking label, and shrinking value', () => {
      expect(WIZARD_REVIEW_ROW_STYLES.row.gap).toBe(Spacing.space3);
      expect(WIZARD_REVIEW_ROW_STYLES.row.gap).toBeGreaterThanOrEqual(12);
      expect(WIZARD_REVIEW_ROW_STYLES.row.alignItems).toBe('flex-start');
      expect(WIZARD_REVIEW_ROW_STYLES.label.flexShrink).toBe(0);
      expect(WIZARD_REVIEW_ROW_STYLES.value.flexShrink).toBe(1);
    });

    it('applies WIZARD_REVIEW_ROW_STYLES in ServiceStep6Review rendered rows and all 5 review steps', async () => {
      await render(
        <ServiceStep6Review
          formData={{
            ...defaultServiceFormData,
            serviceType: 'MAINTENANCE',
            providerType: 'WORKSHOP',
            providerName: 'ورشة الخليج لصيانة السيارات',
            title: 'صيانة شاملة لجميع أنواع السيارات اليابانية والكورية والأوروبية',
            specializations: ['ميكانيكا', 'كهرباء', 'تكييف', 'سمكرة ودهان', 'فحص كمبيوتر', 'أخرى'],
            description: 'وصف تفصيلي للخدمة',
            isHomeService: false,
            workingDays: ['السبت', 'الأحد', 'الاثنين'],
            workingHoursOpen: '08:00',
            workingHoursClose: '20:00',
            governorateId: 1,
            wilayaId: 101,
            governorateNameAr: 'مسقط',
            wilayaNameAr: 'السيب',
          }}
          onEditStep={jest.fn()}
        />
      );

      const labelNode = screen.getByText('التخصصات');
      const valueNode = screen.getByText(/ميكانيكا، كهرباء/);
      const rowNode = labelNode.parent;

      expect(StyleSheet.flatten(rowNode?.props.style).gap).toBe(Spacing.space3);
      expect(StyleSheet.flatten(labelNode.props.style).flexShrink).toBe(0);
      expect(StyleSheet.flatten(valueNode.props.style).flexShrink).toBe(1);

      for (const file of [
        'src/components/services/wizard/ServiceStep6Review.tsx',
        'src/components/cars/wizard/CarStep5Review.tsx',
        'src/components/buses/wizard/BusStep6Review.tsx',
        'src/components/equipment/wizard/EquipmentStep5Review.tsx',
        'src/components/parts/wizard/PartStep6Review.tsx',
      ]) {
        expect(readRepoFile(file)).toContain('WIZARD_REVIEW_ROW_STYLES');
      }
    });
  });
});
