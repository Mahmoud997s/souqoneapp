import React from 'react';
import { LayoutAnimation, StyleSheet } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import { VisualFiltersBase } from '../components/ui/VisualFiltersBase';
import { FilterGlassTokens, SoftTactileTokens, QuickChipTokens } from '../constants/filterGlassTokens';
import { Colors } from '../constants/colors';

describe('D-359/D-377/D-379: Soft tactile VisualFilters, transparent page bg, no tab animation, glass tab bar preserved', () => {
  it('VisualFiltersBase removes LayoutAnimation on tab switch, keeps glass tab bar, and applies raised/inset tokens on transparent page bg', async () => {
    const layoutSpy = jest.spyOn(LayoutAnimation, 'configureNext');

    const { getByTestId, getByLabelText, queryByTestId } = await render(
      <VisualFiltersBase
        tabs={[
          {
            id: 'brands',
            label: 'الماركات',
            items: [
              { id: 'toyota', name: 'تويوتا', isSelected: false, onPress: jest.fn() },
              { id: 'nissan', name: 'نيسان', isSelected: true, onPress: jest.fn() },
            ],
          },
          {
            id: 'types',
            label: 'الأنواع',
            items: [{ id: 'sedan', name: 'سيدان', isSelected: false, onPress: jest.fn() }],
          },
        ]}
      />
    );

    // Segmented tab bar stays glass
    expect(getByTestId('visual-filters-track-glass-layers')).toBeTruthy();

    // Content area uses transparent page bg & preserves original minHeight (42 single-row)
    const contentAreaStyle = StyleSheet.flatten(getByTestId('visual-filters-content-area').props.style);
    expect(contentAreaStyle.backgroundColor).toBe(Colors.transparent);
    expect(contentAreaStyle.minHeight).toBe(42);

    // Cards no longer use FilterGlassSurface
    expect(queryByTestId('visual-filter-item-glass-toyota-layers')).toBeNull();
    expect(queryByTestId('visual-filter-item-glass-nissan-layers')).toBeNull();

    // Unselected card is plain flat with single hairline border (D-380 Part 3)
    const toyotaCard = getByLabelText('تويوتا').parent;
    const toyotaStyle = StyleSheet.flatten(toyotaCard?.props.style);
    expect(toyotaStyle.backgroundColor).toBe(QuickChipTokens.normal.bg);
    expect(toyotaStyle.borderRadius).toBe(FilterGlassTokens.card.borderRadius);
    expect(toyotaStyle.borderColor).toBe(QuickChipTokens.normal.borderColor);
    expect(toyotaStyle.shadowOpacity).toBeUndefined();
    expect(toyotaStyle.boxShadow).toBeUndefined();
    expect(toyotaStyle.elevation).toBeUndefined();

    // Selected card is solid primary without inset overlay (D-380 Part 3)
    const nissanStyle = StyleSheet.flatten(getByLabelText('نيسان').parent?.props.style);
    expect(nissanStyle.backgroundColor).toBe(Colors.primaryStrong);
    expect(nissanStyle.borderColor).toBe(Colors.primaryStrong);
    expect(queryByTestId('visual-filter-item-inset-nissan')).toBeNull();

    // Tab switch does NOT invoke LayoutAnimation
    fireEvent.press(getByLabelText('الأنواع'));
    expect(layoutSpy).not.toHaveBeenCalled();

    // Size tokens unchanged
    expect(FilterGlassTokens.card.borderRadius).toBe(8);
    expect(FilterGlassTokens.card.text.fontSize).toBe(11);

    layoutSpy.mockRestore();
  });
});
