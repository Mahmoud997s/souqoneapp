/**
 * Short names for the card pills, so three pills fit on one line with no "...".
 * The full names stay in the forms and on the listing page. A code missing here falls back to the
 * full name, then to the code itself.
 */

export const CARD_PART_CATEGORY_SHORT: Record<string, string> = {
  ENGINE: 'محرك',
  BODY: 'بودي',
  ELECTRICAL: 'كهرباء',
  SUSPENSION: 'تعليق',
  BRAKES: 'فرامل',
  INTERIOR: 'داخلية',
  TIRES: 'إطارات',
  BATTERIES: 'بطاريات',
  OILS: 'زيوت',
  ACCESSORIES: 'إكسسوارات',
  OTHER: 'أخرى',
}

/** What an operator is, in the words people call them by. */
export const CARD_OPERATOR_TYPE_SHORT: Record<string, string> = {
  DRIVER: 'سايق',
  OPERATOR: 'مشغّل معدات',
  TECHNICIAN: 'فني',
  MAINTENANCE: 'فني صيانة',
}

export const CARD_SERVICE_TYPE_SHORT: Record<string, string> = {
  MAINTENANCE: 'صيانة',
  CLEANING: 'غسيل وتلميع',
  MODIFICATION: 'تعديل',
  INSPECTION: 'فحص',
  BODYWORK: 'سمكرة ودهان',
  ACCESSORIES_INSTALL: 'إكسسوارات',
  KEYS_LOCKS: 'مفاتيح',
  TOWING: 'سطحات',
  OTHER_SERVICE: 'خدمات أخرى',
}

export const CARD_PROVIDER_TYPE_SHORT: Record<string, string> = {
  WORKSHOP: 'ورشة',
  INDIVIDUAL: 'فني مستقل',
  MOBILE: 'خدمة متنقلة',
  COMPANY: 'مركز معتمد',
}
