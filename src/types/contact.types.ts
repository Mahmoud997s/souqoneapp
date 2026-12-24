export type ContactActionType = 'call' | 'whatsapp' | 'chat' | 'reveal'

export type ContactEntityType =
  | 'LISTING'
  | 'BUS_LISTING'
  | 'EQUIPMENT_LISTING'
  | 'OPERATOR_LISTING'
  | 'SPARE_PART'
  | 'CAR_SERVICE'
  | 'DRIVER_JOB'
  | 'JOB'
  | 'DRIVER_PROFILE'
  | 'EMPLOYER_PROFILE'
  | 'CARRIER_PROFILE'
  | 'TRANSPORT_REQUEST'
  | (string & {})
