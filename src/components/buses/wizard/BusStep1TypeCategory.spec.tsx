import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { BusStep1TypeCategory } from './BusStep1TypeCategory';
import { BusWizardData } from '../../../store/busWizardStore';

jest.mock('expo-blur', () => ({
  BlurView: ({ children }: any) => <>{children}</>,
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
}));

const mockData: BusWizardData = {
  dealType: '',
  hasContract: false,
  busType: '',
  make: '',
  model: '',
  manufacturerId: null,
  modelId: null,
  year: '',
  capacity: '',
  condition: 'USED',
  transmission: 'MANUAL',
  fuelType: 'DIESEL',
  mileage: '',
  plateNumber: '',
  features: [],
  price: '',
  currency: 'OMR',
  isPriceNegotiable: false,
  dailyPrice: '',
  monthlyPrice: '',
  withDriver: false,
  contractType: 'COMPANY',
  contractClient: '',
  contractMonthly: '',
  contractDuration: '',
  contractExpiry: null,
  title: '',
  description: '',
  governorateId: null,
  wilayaId: null,
  governorateNameAr: '',
  wilayaNameAr: '',
  latitude: null,
  longitude: null,
  images: [],
  existingImages: [],
  removedImageIds: [],
  whatsappEnabled: false,
};

describe('BusStep1TypeCategory', () => {
  const mockOnUpdateField = jest.fn();

  const defaultProps = {
    data: mockData,
    errors: {},
    onUpdateField: mockOnUpdateField,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders intro banner and section titles correctly', async () => {
    await render(<BusStep1TypeCategory {...defaultProps} />);
    expect(screen.getByText('سوق الحافلات')).toBeTruthy();
    expect(screen.getByText('نوع الإعلان *')).toBeTruthy();
    expect(screen.getByText('فئة الحافلة *')).toBeTruthy();
  });

  it('renders both bus dealType options (SALE and RENTAL)', async () => {
    await render(<BusStep1TypeCategory {...defaultProps} />);
    await fireEvent.press(screen.getByTestId('bus-listing-type-select'));
    expect(screen.getByTestId('listing-type-SALE')).toBeTruthy();
    expect(screen.getByTestId('listing-type-RENTAL')).toBeTruthy();
    expect(screen.queryByTestId('listing-type-WANTED')).toBeNull();
  });

  it('renders all 5 bus type category options', async () => {
    await render(<BusStep1TypeCategory {...defaultProps} />);
    await fireEvent.press(screen.getByTestId('bus-type-select'));
    expect(screen.getByTestId('bus-type-MINI_BUS')).toBeTruthy();
    expect(screen.getByTestId('bus-type-MEDIUM_BUS')).toBeTruthy();
    expect(screen.getByTestId('bus-type-LARGE_BUS')).toBeTruthy();
    expect(screen.getByTestId('bus-type-COASTER')).toBeTruthy();
    expect(screen.getByTestId('bus-type-SCHOOL_BUS')).toBeTruthy();
  });

  it('calls onUpdateField with dealType when a deal type is pressed, and shows/hides contract switch', async () => {
    await render(<BusStep1TypeCategory {...defaultProps} />);
    expect(screen.queryByTestId('bus-has-contract-switch')).toBeNull();

    await fireEvent.press(screen.getByTestId('bus-listing-type-select'));
    await fireEvent.press(screen.getByTestId('listing-type-SALE'));
    expect(mockOnUpdateField).toHaveBeenCalledWith('dealType', 'SALE');
  });

  it('keeps the deal type of a rented bus, and says why', async () => {
    await render(<BusStep1TypeCategory {...defaultProps} data={{ ...mockData, dealType: 'RENTAL', isDealTypeLocked: true }} />);
    await fireEvent.press(screen.getByTestId('bus-listing-type-select'));
    expect(screen.queryByTestId('listing-type-SALE')).toBeNull();
    expect(screen.getByText('الإعلان مؤجر الآن. أعد إتاحته للإيجار أولاً لتغيير نوعه')).toBeTruthy();
  });

  it('shows contract switch for SALE and clears hasContract when switching to RENTAL', async () => {
    const saleWithContract = { ...mockData, dealType: 'SALE', hasContract: true };
    await render(<BusStep1TypeCategory {...defaultProps} data={saleWithContract} />);

    const contractSwitch = screen.getByTestId('bus-has-contract-switch');
    expect(contractSwitch).toBeTruthy();
    await fireEvent(contractSwitch, 'valueChange', false);
    expect(mockOnUpdateField).toHaveBeenCalledWith('hasContract', false);

    mockOnUpdateField.mockClear();
    await fireEvent.press(screen.getByTestId('bus-listing-type-select'));
    await fireEvent.press(screen.getByTestId('listing-type-RENTAL'));
    expect(mockOnUpdateField).toHaveBeenCalledWith('dealType', 'RENTAL');
    expect(mockOnUpdateField).toHaveBeenCalledWith('hasContract', false);
  });

  it('calls onUpdateField with correct key and value when a bus category is pressed', async () => {
    await render(<BusStep1TypeCategory {...defaultProps} />);
    await fireEvent.press(screen.getByTestId('bus-type-select'));
    const coasterOption = screen.getByTestId('bus-type-COASTER');

    await fireEvent.press(coasterOption);
    expect(mockOnUpdateField).toHaveBeenCalledWith('busType', 'COASTER');
  });

  it('displays validation errors when passed via errors prop', async () => {
    const propsWithErrors = {
      ...defaultProps,
      errors: {
        dealType: 'الرجاء اختيار نوع الإعلان',
        busType: 'الرجاء اختيار فئة الحافلة',
      },
    };

    await render(<BusStep1TypeCategory {...propsWithErrors} />);

    expect(screen.getByTestId('error-bus-listing-type')).toBeTruthy();
    expect(screen.getByText('الرجاء اختيار نوع الإعلان')).toBeTruthy();
    expect(screen.getByTestId('error-bus-type')).toBeTruthy();
    expect(screen.getByText('الرجاء اختيار فئة الحافلة')).toBeTruthy();
  });
});
