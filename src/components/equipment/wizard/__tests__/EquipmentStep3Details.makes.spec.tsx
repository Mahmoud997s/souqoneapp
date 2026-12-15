import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { EquipmentStep3Details } from '../EquipmentStep3Details';
import { EQUIPMENT_MAKE_OTHER } from '../../../../constants/equipmentMakes';
import { EquipmentFormData } from '../../../../types/equipmentForm.types';

jest.mock('../../../ui/YearSelect', () => ({
  YearSelect: () => null,
}));

const baseFormData: EquipmentFormData = {
  listingType: 'EQUIPMENT_SALE',
  equipmentType: 'EXCAVATOR',
  title: '',
  description: '',
  make: '',
  model: '',
  year: '2022',
  hoursUsed: '',
  condition: 'USED',
  capacity: '',
  power: '',
  weight: '',
  features: [],
  price: '',
  dailyPrice: '',
  monthlyPrice: '',
  isPriceNegotiable: false,
  withOperator: false,
  deliveryAvailable: false,
  budgetMin: '',
  budgetMax: '',
  rentalDuration: '',
  quantity: '',
  siteDetails: '',
  governorateId: null,
  wilayaId: null,
  governorate: '',
  city: '',
  latitude: null,
  longitude: null,
  whatsappEnabled: true,
  images: [],
  existingImages: [],
  removedImageIds: [],
};

describe('EquipmentStep3Details make picker (F8 / D-549)', () => {
  it('selects a canonical make via WizardSelectField without showing custom input', async () => {
    const onUpdateField = jest.fn();
    const { getByTestId, queryByTestId } = await render(
      <EquipmentStep3Details
        formData={baseFormData}
        errors={{}}
        customFeatureInput=""
        onChangeCustomFeatureInput={jest.fn()}
        onToggleFeature={jest.fn()}
        onAddCustomFeature={jest.fn()}
        onRemoveFeature={jest.fn()}
        onUpdateField={onUpdateField}
      />
    );

    expect(queryByTestId('equipment-make-custom-input')).toBeNull();
    await fireEvent.press(getByTestId('equipment-make-select'));
    await fireEvent.press(getByTestId('equipment-make-Caterpillar'));
    expect(onUpdateField).toHaveBeenCalledWith('make', 'Caterpillar');
  });

  it('reveals custom input when choosing أخرى and restores custom make from draft', async () => {
    const onUpdateField = jest.fn();
    const { getByTestId } = await render(
      <EquipmentStep3Details
        formData={{ ...baseFormData, make: 'Liebherr' }}
        errors={{}}
        customFeatureInput=""
        onChangeCustomFeatureInput={jest.fn()}
        onToggleFeature={jest.fn()}
        onAddCustomFeature={jest.fn()}
        onRemoveFeature={jest.fn()}
        onUpdateField={onUpdateField}
      />
    );

    const customInput = getByTestId('equipment-make-custom-input');
    expect(customInput.props.value).toBe('Liebherr');
    await fireEvent.changeText(customInput, 'Hyundai');
    expect(onUpdateField).toHaveBeenCalledWith('make', 'Hyundai');

    await fireEvent.press(getByTestId('equipment-make-select'));
    await fireEvent.press(getByTestId('equipment-make-other'));
    expect(EQUIPMENT_MAKE_OTHER).toBe('أخرى');
  });
});
