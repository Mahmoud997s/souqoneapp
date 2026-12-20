import { BusWizardData } from '../store/busWizardStore'

export interface BusPayload extends Record<string, unknown> {
  title: string
  description: string
  dealType: string
  hasContract: boolean
  busType: string
  make: string
  model: string
  year: number
  capacity: number
  currency: string
  governorateId: number
  wilayaId: number
  whatsappEnabled?: boolean
  images?: string[]
}

export function buildBusPayload(data: BusWizardData, images?: string[]): BusPayload {
  const hasContract = data.dealType === 'SALE' ? Boolean(data.hasContract) : false
  const payload: BusPayload = {
    title: data.title.trim(),
    description: data.description.trim(),
    dealType: data.dealType,
    hasContract,
    busType: data.busType,
    make: data.make.trim(),
    model: data.model.trim(),
    year: Number(data.year),
    capacity: Number(data.capacity),
    currency: 'OMR',
    governorateId: Number(data.governorateId),
    wilayaId: Number(data.wilayaId),
  }

  // Optional string IDs (explicit null if free-text)
  payload.manufacturerId = data.manufacturerId && data.manufacturerId.trim() ? data.manufacturerId.trim() : null
  payload.modelId = data.modelId && data.modelId.trim() ? data.modelId.trim() : null

  // Mileage
  if (data.mileage && data.mileage.trim()) {
    payload.mileage = Number(data.mileage)
  }

  // Enums
  if (data.fuelType) payload.fuelType = data.fuelType
  if (data.transmission) payload.transmission = data.transmission
  if (data.condition) payload.condition = data.condition

  // Arrays
  if (data.features && data.features.length > 0) {
    payload.features = data.features
  }

  // Plate
  if (data.plateNumber && data.plateNumber.trim()) {
    payload.plateNumber = data.plateNumber.trim()
  }

  // Pricing branches
  if (data.dealType === 'SALE') {
    if (data.price && data.price.trim()) {
      payload.price = Number(data.price)
    }
    payload.isPriceNegotiable = Boolean(data.isPriceNegotiable)
  }

  if (data.dealType === 'RENTAL') {
    if (data.dailyPrice && data.dailyPrice.trim()) {
      payload.dailyPrice = Number(data.dailyPrice)
    }
    if (data.monthlyPrice && data.monthlyPrice.trim()) {
      payload.monthlyPrice = Number(data.monthlyPrice)
    }
    payload.withDriver = Boolean(data.withDriver)
  }

  if (hasContract) {
    if (data.contractType) payload.contractType = data.contractType
    if (data.contractClient && data.contractClient.trim()) {
      payload.contractClient = data.contractClient.trim()
    }
    if (data.contractMonthly && data.contractMonthly.trim()) {
      payload.contractMonthly = Number(data.contractMonthly)
    }
    if (data.contractDuration && data.contractDuration.trim()) {
      payload.contractDuration = Number(data.contractDuration)
    }
    if (data.contractExpiry && data.contractExpiry.trim()) {
      payload.contractExpiry = data.contractExpiry.trim()
    }
  }

  // Coordinates
  if (data.latitude != null) payload.latitude = data.latitude
  if (data.longitude != null) payload.longitude = data.longitude

  // Contact: numbers always come from the owner's account; only the WhatsApp switch is sent
  payload.whatsappEnabled = data.whatsappEnabled === true

  if (images && images.length > 0) {
    payload.images = images
  }

  return payload
}
