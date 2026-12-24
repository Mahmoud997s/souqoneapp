import React from 'react';
import { StyleSheet } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import { WizardOptionChip } from '../components/wizard/WizardOptionChip';
import { Colors } from '../constants/colors';
import { Fonts } from '../constants/typography';

describe('D-369: WizardOptionChip', () => {
  it('WizardOptionChip renders TopBarGlassSurface ice-control when unselected and Colors.primary + white text when selected, without flex: 1', async () => {
    const onPress = jest.fn();
    const unselectedRender = await render(
      <WizardOptionChip testID="opt-chip" label="أوتوماتيك" selected={false} onPress={onPress} />
    );

    expect(unselectedRender.getByTestId('opt-chip-glass-layers')).toBeTruthy();
    expect(unselectedRender.getByTestId('opt-chip-glass-backing')).toBeTruthy();
    const unselectedBtnStyle = StyleSheet.flatten(unselectedRender.getByTestId('opt-chip').props.style);
    expect(unselectedBtnStyle.flex).toBeUndefined();
    const unselectedTextStyle = StyleSheet.flatten(unselectedRender.getByText('أوتوماتيك').props.style);
    expect(unselectedTextStyle.fontFamily).toBe(Fonts.regular);

    fireEvent.press(unselectedRender.getByTestId('opt-chip'));
    expect(onPress).toHaveBeenCalledTimes(1);

    const selectedRender = await render(
      <WizardOptionChip testID="opt-chip-sel" label="أوتوماتيك" selected onPress={onPress} />
    );
    expect(selectedRender.queryByTestId('opt-chip-sel-glass-layers')).toBeNull();
    const selectedBtnStyle = StyleSheet.flatten(selectedRender.getByTestId('opt-chip-sel').props.style);
    expect(selectedBtnStyle.backgroundColor).toBe(Colors.primaryStrong);
    expect(selectedBtnStyle.flex).toBeUndefined();
    const selectedTextStyle = StyleSheet.flatten(selectedRender.getByText('أوتوماتيك').props.style);
    expect(selectedTextStyle.fontFamily).toBe(Fonts.bold);
    expect(selectedTextStyle.color).toBe(Colors.surface);
  });
});
