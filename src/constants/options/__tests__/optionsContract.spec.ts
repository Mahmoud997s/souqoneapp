import contract from '../options-contract.json';
import { USED_CONDITIONS, buildConditionParams } from '../conditions';
import {
  BODY_TYPES,
  DRIVE_TYPES,
  CANCELLATION_POLICIES,
  FUEL_TYPES,
  TRANSMISSION_TYPES,
  CAR_LISTING_TYPES,
} from '../../cars';
import { COMMON_SPECIALIZATIONS } from '../../services';
import { EQUIPMENT_CONDITIONS } from '../../equipment';
import { EQUIPMENT_MAKES } from '../../equipmentMakes';

const sorted = (arr: readonly string[]) => [...arr].sort();

describe('options-contract.json parity', () => {
  it('BODY_TYPES matches contract.bodyType', () => {
    expect(sorted(BODY_TYPES.map((o) => o.value))).toEqual(sorted(contract.bodyType));
  });

  it('EQUIPMENT_MAKES matches contract.equipmentMake', () => {
    expect(sorted(EQUIPMENT_MAKES.map((m) => m.key))).toEqual(sorted(contract.equipmentMake));
  });

  it('DRIVE_TYPES matches contract.driveType', () => {
    expect(sorted(DRIVE_TYPES.map((o) => o.value))).toEqual(sorted(contract.driveType));
  });

  it('CANCELLATION_POLICIES matches contract.cancellationPolicy', () => {
    expect(sorted(CANCELLATION_POLICIES.map((o) => o.value))).toEqual(
      sorted(contract.cancellationPolicy)
    );
  });

  it('FUEL_TYPES matches contract.fuelType', () => {
    expect(sorted(FUEL_TYPES.map((o) => o.value))).toEqual(sorted(contract.fuelType));
  });

  it('TRANSMISSION_TYPES matches contract.transmission', () => {
    expect(sorted(TRANSMISSION_TYPES.map((o) => o.value))).toEqual(
      sorted(contract.transmission)
    );
  });

  it('CAR_LISTING_TYPES matches contract.listingType', () => {
    expect(sorted(CAR_LISTING_TYPES.map((o) => o.value))).toEqual(
      sorted(contract.listingType)
    );
  });

  it('COMMON_SPECIALIZATIONS matches contract.serviceSpecializations', () => {
    expect(Object.keys(COMMON_SPECIALIZATIONS).sort()).toEqual(
      Object.keys(contract.serviceSpecializations).sort()
    );
    for (const [serviceType, values] of Object.entries(contract.serviceSpecializations)) {
      expect(sorted(COMMON_SPECIALIZATIONS[serviceType] ?? [])).toEqual(sorted(values));
    }
  });

  it('EQUIPMENT_CONDITIONS matches contract.itemCondition', () => {
    expect(sorted(EQUIPMENT_CONDITIONS.map((o) => o.id))).toEqual(
      sorted(contract.itemCondition)
    );
  });

  it('USED_CONDITIONS equals contract.itemCondition minus NEW and buildConditionParams maps USED/other/empty', () => {
    expect(USED_CONDITIONS).toEqual(contract.itemCondition.filter((c) => c !== 'NEW'));
    expect(buildConditionParams('USED')).toEqual({
      conditions: contract.itemCondition.filter((c) => c !== 'NEW').join(','),
    });
    expect(buildConditionParams('NEW')).toEqual({ condition: 'NEW' });
    expect(buildConditionParams('')).toEqual({});
    expect(buildConditionParams(undefined)).toEqual({});
  });
});
