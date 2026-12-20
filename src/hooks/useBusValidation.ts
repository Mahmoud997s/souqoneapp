import { useMemo } from 'react';
import { BusWizardData, useBusWizardStore } from '../store/busWizardStore';
import { MAX_IMAGES_BY_SECTION } from '../constants/options/imageLimits';
import { getMaxListingYear, MIN_LISTING_YEAR_BY_SECTION } from '../utils/listingYear';

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export function validateStep1(data: BusWizardData): ValidationResult {
  const errors: Record<string, string> = {};

  if (!data.dealType) {
    errors.dealType = 'الرجاء اختيار نوع الإعلان';
  }
  if (!data.busType) {
    errors.busType = 'الرجاء اختيار فئة الحافلة';
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateStep2(data: BusWizardData): ValidationResult {
  const errors: Record<string, string> = {};
  const totalImages = (data.images?.length || 0) + (data.existingImages?.length || 0);

  if (totalImages < 1) {
    errors.images = 'يرجى إضافة صورة واحدة على الأقل للاستمرار';
  } else if (totalImages > MAX_IMAGES_BY_SECTION.buses) {
    errors.images = `لا يمكن تجاوز ${MAX_IMAGES_BY_SECTION.buses} صور`;
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateStep3(data: BusWizardData): ValidationResult {
  const errors: Record<string, string> = {};

  const trimmedTitle = data.title?.trim() ?? '';
  if (trimmedTitle.length < 3) {
    errors.title = 'يجب أن يكون العنوان 3 أحرف على الأقل';
  } else if (data.title.length > 200) {
    errors.title = 'يجب ألا يتجاوز العنوان 200 حرف';
  }

  const trimmedDesc = data.description?.trim() ?? '';
  if (trimmedDesc.length < 10) {
    errors.description = 'يجب أن يكون الوصف 10 أحرف على الأقل';
  } else if (data.description.length > 2000) {
    errors.description = 'يجب ألا يتجاوز الوصف 2000 حرف';
  }

  if (!data.make || !data.make.trim()) {
    errors.make = 'الرجاء اختيار الماركة';
  }
  if (!data.model || !data.model.trim()) {
    errors.model = 'الرجاء إدخال الموديل';
  }
  const maxYear = getMaxListingYear();
  if (
    !data.year ||
    !data.year.trim() ||
    isNaN(Number(data.year)) ||
    Number(data.year) < MIN_LISTING_YEAR_BY_SECTION.buses ||
    Number(data.year) > maxYear
  ) {
    errors.year = `يرجى إدخال سنة صنع صحيحة (${MIN_LISTING_YEAR_BY_SECTION.buses}-${maxYear})`;
  }
  if (!data.capacity || !data.capacity.trim() || isNaN(Number(data.capacity)) || Number(data.capacity) < 1) {
    errors.capacity = 'الرجاء إدخال عدد المقاعد';
  }
  const mileageTrimmed = data.mileage?.trim() ?? '';
  if (data.condition !== 'NEW') {
    if (!mileageTrimmed || isNaN(Number(mileageTrimmed)) || Number(mileageTrimmed) < 0) {
      errors.mileage = 'الرجاء إدخال الممشى';
    }
  } else if (mileageTrimmed && (isNaN(Number(mileageTrimmed)) || Number(mileageTrimmed) < 0)) {
    errors.mileage = 'الرجاء إدخال الممشى';
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateStep4(data: BusWizardData): ValidationResult {
  const errors: Record<string, string> = {};

  if (data.dealType === 'SALE') {
    if (!data.price || !data.price.trim()) {
      errors.price = 'الرجاء إدخال السعر';
    }
    if (!data.condition) {
      errors.condition = 'الرجاء اختيار حالة الحافلة';
    }
  }

  if (data.dealType === 'RENTAL') {
    if (!data.dailyPrice?.trim() && !data.monthlyPrice?.trim()) {
      errors.dailyPrice = 'الرجاء إدخال الإيجار اليومي أو الشهري';
    }
  }

  if (data.dealType === 'SALE' && data.hasContract) {
    if (!data.contractType) {
      errors.contractType = 'الرجاء اختيار نوع العقد';
    }
    if (!data.contractClient || !data.contractClient.trim()) {
      errors.contractClient = 'الرجاء إدخال الجهة';
    }
    if (!data.contractMonthly || !data.contractMonthly.trim()) {
      errors.contractMonthly = 'الرجاء إدخال القيمة';
    }
    if (!data.contractDuration || !data.contractDuration.trim()) {
      errors.contractDuration = 'الرجاء إدخال المدة المتبقية';
    }
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateStep5(data: BusWizardData): ValidationResult {
  const errors: Record<string, string> = {};

  if (data.governorateId === null || data.governorateId === undefined) {
    errors.governorateId = 'الرجاء اختيار المحافظة';
  }
  if (data.wilayaId === null || data.wilayaId === undefined) {
    errors.wilayaId = 'الرجاء اختيار الولاية';
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateStep(step: number, data: BusWizardData): ValidationResult {
  switch (step) {
    case 1:
      return validateStep1(data);
    case 2:
      return validateStep2(data);
    case 3:
      return validateStep3(data);
    case 4:
      return validateStep4(data);
    case 5:
      return validateStep5(data);
    case 6:
      return { isValid: true, errors: {} };
    default:
      return { isValid: true, errors: {} };
  }
}

export function useBusValidation(step?: number) {
  const data = useBusWizardStore((state) => state.data);

  const stepResult = useMemo(() => {
    if (step === undefined) return { isValid: true, errors: {} };
    return validateStep(step, data);
  }, [step, data]);

  return {
    validateStep: (s: number, customData?: BusWizardData) => validateStep(s, customData || data),
    isValid: stepResult.isValid,
    errors: stepResult.errors,
  };
}
