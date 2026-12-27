import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { QuickFilterModal, QuickFilterOption } from '../QuickFilterModal';
import { FilterGlassTokens } from '../../../constants/filterGlassTokens';
import { locationsApi } from '../../../api/locations';
import { useFilterLocations } from '../../../hooks/useFilterLocations';
import {
  buildQuickFilterDropdownData,
  applyQuickFilterDropdownSelection,
} from '../../../utils/browse-filters/quickFilterDropdown';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('../../../api/locations', () => ({
  locationsApi: {
    getGovernorates: jest.fn(),
    getWilayas: jest.fn(),
  },
}));

describe('QuickFilterModal - Pure Controlled Component', () => {
  const sampleOptions: QuickFilterOption[] = [
    { id: 'opt1', label: 'الخيار الأول' },
    { id: 'opt2', label: 'الخيار الثاني' },
    { id: 'opt3', label: 'الخيار الثالث' },
  ];

  it('renders null when visible is false', async () => {
    const { toJSON } = await render(
      <QuickFilterModal
        visible={false}
        title="تصفية تجريبية"
        options={sampleOptions}
        onSelect={jest.fn()}
        onClose={jest.fn()}
      />
    );
    expect(toJSON()).toBeNull();
  });

  it('renders title and all options when visible is true', async () => {
    const { getByText } = await render(
      <QuickFilterModal
        visible={true}
        title="اختر القسم"
        options={sampleOptions}
        onSelect={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(getByText('اختر القسم')).toBeTruthy();
    expect(getByText('الخيار الأول')).toBeTruthy();
    expect(getByText('الخيار الثاني')).toBeTruthy();
    expect(getByText('الخيار الثالث')).toBeTruthy();
  });

  it('highlights the selected option matching selectedId', async () => {
    const { getByTestId } = await render(
      <QuickFilterModal
        visible={true}
        title="اختر خياراً"
        options={sampleOptions}
        selectedId="opt2"
        onSelect={jest.fn()}
        onClose={jest.fn()}
        accentColor="#0066CC"
      />
    );

    expect(getByTestId('checkmark-icon')).toBeTruthy();
  });

  it('calls onSelect with the option id and triggers onClose on click', async () => {
    const onSelect = jest.fn();
    const onClose = jest.fn();

    const { getByText } = await render(
      <QuickFilterModal
        visible={true}
        title="اختر خياراً"
        options={sampleOptions}
        onSelect={onSelect}
        onClose={onClose}
      />
    );

    fireEvent.press(getByText('الخيار الثاني'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('opt2');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when close button is pressed', async () => {
    const onClose = jest.fn();

    const { getByTestId } = await render(
      <QuickFilterModal
        visible={true}
        title="اختر خياراً"
        options={sampleOptions}
        onSelect={jest.fn()}
        onClose={onClose}
      />
    );

    fireEvent.press(getByTestId('quick-filter-modal-close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when modal overlay is pressed', async () => {
    const onClose = jest.fn();

    const { getByTestId } = await render(
      <QuickFilterModal
        visible={true}
        title="اختر خياراً"
        options={sampleOptions}
        onSelect={jest.fn()}
        onClose={onClose}
      />
    );

    fireEvent.press(getByTestId('quick-filter-modal-overlay'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('applies FilterGlassTokens.sheet styles to modal card, title, and option text', async () => {
    const { getByText } = await render(
      <QuickFilterModal
        visible={true}
        title="تصفية زجاجية"
        options={sampleOptions}
        onSelect={jest.fn()}
        onClose={jest.fn()}
      />
    );

    const titleText = getByText('تصفية زجاجية');
    expect(titleText.props.style).toEqual(
      expect.objectContaining({
        color: FilterGlassTokens.sheet.titleColor,
        ...FilterGlassTokens.sheet.titleText,
      })
    );

    const optionText = getByText('الخيار الأول');
    expect(optionText.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          color: FilterGlassTokens.sheet.optionTextColor,
          ...FilterGlassTokens.sheet.optionText,
        }),
      ])
    );
  });
});

interface QuickFilterHarnessProps<TFilters extends object> {
  visible: boolean;
  activeDropdown: string | null;
  onClose: () => void;
  filters: TFilters;
  setFilters: (next: TFilters) => void;
}

function QuickFilterModalHarness<TFilters extends object>({
  visible,
  activeDropdown,
  onClose,
  filters,
  setFilters,
}: QuickFilterHarnessProps<TFilters>) {
  const { governorates } = useFilterLocations(
    undefined,
    visible && (activeDropdown === 'city' || activeDropdown === 'governorate'),
  );
  const dropdownData = buildQuickFilterDropdownData({
    activeDropdown,
    filters,
    governorates,
  });

  return (
    <QuickFilterModal
      visible={visible && !!dropdownData}
      title={dropdownData?.title ?? ''}
      options={dropdownData?.options ?? []}
      selectedId={dropdownData?.selectedId}
      onSelect={(optionId) => {
        if (!activeDropdown) return;
        setFilters(
          applyQuickFilterDropdownSelection({
            activeDropdown,
            optionId,
            filters,
                    governorates,
          }),
        );
      }}
      onClose={onClose}
    />
  );
}

describe('QuickFilterModal - Services Dropdown Characterization (D-388)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (locationsApi.getGovernorates as jest.Mock).mockResolvedValue([
      { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
      { id: 2, nameAr: 'ظفار', nameEn: 'Dhofar' },
    ]);
  });

  it('renders null when visible is false', async () => {
    const { toJSON } = await render(
      <QuickFilterModalHarness
        visible={false}
        activeDropdown="serviceType"
        onClose={jest.fn()}
        filters={{}}
        setFilters={jest.fn()}
      />
    );
    expect(toJSON()).toBeNull();
  });

  it('fetches and selects governorate via useFilterLocations, setting numeric ID and clearing wilayaId', async () => {
    const setFilters = jest.fn();
    const onClose = jest.fn();

    const { getByText } = await render(
      <QuickFilterModalHarness
        visible={true}
        activeDropdown="city"
        onClose={onClose}
        filters={{}}
        setFilters={setFilters}
      />
    );

    await waitFor(() => {
      expect(locationsApi.getGovernorates).toHaveBeenCalledTimes(1);
      expect(getByText('مسقط')).toBeTruthy();
    });

    fireEvent.press(getByText('مسقط'));
    expect(setFilters).toHaveBeenCalledWith({
      governorateId: 1,
      governorate: 'مسقط',
      city: 'مسقط',
      wilayaId: undefined,
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('supports services-specific dropdowns (serviceType, specialization, providerType)', async () => {
    const setFilters = jest.fn();
    const onClose = jest.fn();

    const { getByText } = await render(
      <QuickFilterModalHarness
        visible={true}
        activeDropdown="serviceType"
        onClose={onClose}
        filters={{}}
        setFilters={setFilters}
      />
    );

    await waitFor(() => {
      expect(getByText('نوع الخدمة')).toBeTruthy();
    });
  });

  describe('Services filter rules (M-018 & CodeRabbit)', () => {
    it('writes the specializations array on specialization selection', async () => {
      const setFilters = jest.fn();
      const onClose = jest.fn();

      const { getByText } = await render(
        <QuickFilterModalHarness
          visible={true}
          activeDropdown="specialization"
          onClose={onClose}
          filters={{}}
          setFilters={setFilters}
        />
      );

      await waitFor(() => {
        expect(getByText('التخصص')).toBeTruthy();
      });

      const firstSpec = getByText('شاشات أندرويد وCarPlay');
      expect(firstSpec).toBeTruthy();
      fireEvent.press(firstSpec);

      expect(setFilters).toHaveBeenCalledWith({ specializations: ['ANDROID_CARPLAY_SCREENS'] });
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
