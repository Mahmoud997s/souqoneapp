import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { EquipmentStep3Details } from '../EquipmentStep3Details';
import { EquipmentFormData } from '../../../../types/equipmentForm.types';
import { useEquipmentWizardStore } from '../../../../store/equipmentWizardStore';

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

describe('EquipmentStep3Details make picker & edit flow (F8 / D-549)', () => {
  beforeEach(() => {
    useEquipmentWizardStore.getState().resetDraft();
  });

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

  it('switching from a known make to أخرى reveals custom input and clears make', async () => {
    const onUpdateField = jest.fn();
    const { getByTestId, queryByTestId } = await render(
      <EquipmentStep3Details
        formData={{ ...baseFormData, make: 'Caterpillar' }}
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
    await fireEvent.press(getByTestId('equipment-make-other'));
    expect(onUpdateField).toHaveBeenCalledWith('make', '');
    expect(getByTestId('equipment-make-custom-input')).toBeTruthy();
  });

  it('edit flow: known make opens with that key selected and custom input hidden', async () => {
    useEquipmentWizardStore.getState().initEditMode({
      id: 'eq-1',
      title: 'حفار كاتربيلر',
      description: 'حالة ممتازة',
      equipmentType: 'EXCAVATOR',
      listingType: 'EQUIPMENT_SALE',
      make: 'Caterpillar',
      model: '320D',
      year: 2021,
      condition: 'USED',
      images: [],
    });

    const editFormData = useEquipmentWizardStore.getState().formData;
    expect(editFormData.make).toBe('Caterpillar');

    const { getByText, queryByTestId } = await render(
      <EquipmentStep3Details
        formData={editFormData}
        errors={{}}
        customFeatureInput=""
        onChangeCustomFeatureInput={jest.fn()}
        onToggleFeature={jest.fn()}
        onAddCustomFeature={jest.fn()}
        onRemoveFeature={jest.fn()}
        onUpdateField={jest.fn()}
      />
    );

    expect(getByText('كاتربيلر')).toBeTruthy();
    expect(queryByTestId('equipment-make-custom-input')).toBeNull();
  });

  it('edit flow: custom make opens on أخرى with the text filled and editable', async () => {
    useEquipmentWizardStore.getState().initEditMode({
      id: 'eq-2',
      title: 'حفار ليبهير',
      description: 'حالة ممتازة',
      equipmentType: 'EXCAVATOR',
      listingType: 'EQUIPMENT_SALE',
      make: 'Liebherr',
      model: 'R920',
      year: 2020,
      condition: 'USED',
      images: [],
    });

    const editFormData = useEquipmentWizardStore.getState().formData;
    expect(editFormData.make).toBe('Liebherr');

    const onUpdateField = jest.fn();
    const { getByText, getByTestId } = await render(
      <EquipmentStep3Details
        formData={editFormData}
        errors={{}}
        customFeatureInput=""
        onChangeCustomFeatureInput={jest.fn()}
        onToggleFeature={jest.fn()}
        onAddCustomFeature={jest.fn()}
        onRemoveFeature={jest.fn()}
        onUpdateField={onUpdateField}
      />
    );

    expect(getByText('أخرى')).toBeTruthy();
    const customInput = getByTestId('equipment-make-custom-input');
    expect(customInput.props.value).toBe('Liebherr');
    await fireEvent.changeText(customInput, 'Hyundai');
    expect(onUpdateField).toHaveBeenCalledWith('make', 'Hyundai');
  });
});
