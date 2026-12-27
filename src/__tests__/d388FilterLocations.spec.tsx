import React from 'react';
import fs from 'fs';
import path from 'path';
import { render, waitFor } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { locationsApi } from '../api/locations';
import { useFilterLocations } from '../hooks/useFilterLocations';

jest.mock('../api/locations', () => ({
  locationsApi: {
    getGovernorates: jest.fn(),
    getWilayas: jest.fn(),
  },
}));

const ROOT = path.resolve(__dirname, '../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function LocationProbe({ govId, label }: { govId?: number; label: string }) {
  const { governorates, wilayas } = useFilterLocations(govId, true);
  return (
    <View testID={`probe-${label}`}>
      <Text testID={`govs-${label}`}>{governorates.map((g) => g.nameAr).join(',')}</Text>
      <Text testID={`wilayas-${label}`}>{wilayas.map((w) => w.nameAr).join(',')}</Text>
    </View>
  );
}

describe('D-388 filters: the places are fetched once', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (locationsApi.getGovernorates as jest.Mock).mockResolvedValue([
      { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
      { id: 2, nameAr: 'ظفار', nameEn: 'Dhofar' },
    ]);
    (locationsApi.getWilayas as jest.Mock).mockResolvedValue([
      { id: 10, nameAr: 'السيب', nameEn: 'Seeb' },
    ]);
  });

  describe('2. Shared cached useFilterLocations hook & zero any in filter sheets', () => {
    it('fetches governorates and wilayas once across multiple mounted sheets via cache', async () => {
      const { getByTestId } = await render(
        <View>
          <LocationProbe govId={1} label="sheet1" />
          <LocationProbe govId={1} label="sheet2" />
        </View>,
      );

      await waitFor(() => {
        expect(getByTestId('govs-sheet1').props.children).toBe('مسقط,ظفار');
        expect(getByTestId('govs-sheet2').props.children).toBe('مسقط,ظفار');
        expect(getByTestId('wilayas-sheet1').props.children).toBe('السيب');
        expect(getByTestId('wilayas-sheet2').props.children).toBe('السيب');
      });

      expect(locationsApi.getGovernorates).toHaveBeenCalledTimes(1);
      expect(locationsApi.getWilayas).toHaveBeenCalledTimes(1);
      expect(locationsApi.getWilayas).toHaveBeenCalledWith(1);
    });

    it('uses useFilterLocations in the filter sheets with zero direct locationsApi calls and zero any types', () => {
      const filterSheets = [
        'src/components/filters/OperatorsFilterBottomSheet.tsx',
      ];

      for (const sheet of filterSheets) {
        const src = readRepoFile(sheet);
        expect(src).toContain('useFilterLocations');
        expect(src).not.toContain('locationsApi');
        expect(src).not.toMatch(/:\s*any\b|\bas\s+any\b/);
      }

      expect(readRepoFile('src/hooks/useFilterLocations.ts')).not.toContain(
        'clearFilterLocationsCache',
      );
    });
  });
});
