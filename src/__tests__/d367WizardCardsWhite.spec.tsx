import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { WizardCard } from '../components/ui/WizardCard';
import { Colors } from '../constants/colors';

describe('D-367: Wizard cards use white Colors.surface like intro card', () => {
  it('WizardCard renders backgroundColor Colors.surface with border and no GlassSurface', async () => {
    const { getByTestId, queryByTestId } = await render(
      <WizardCard testID="d367-card" title="بيانات">
        <Text>محتوى</Text>
      </WizardCard>
    );

    const card = getByTestId('d367-card');
    const style = StyleSheet.flatten(card.props.style);
    expect(style.backgroundColor).toBe(Colors.surface);
    expect(style.borderColor).toBe(Colors.border);
    expect(style.borderWidth).toBe(1);
    expect(queryByTestId('d367-card-surface')).toBeNull();
    expect(queryByTestId('mock-blur-view')).toBeNull();
  });
});
