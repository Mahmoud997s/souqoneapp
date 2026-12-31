import React from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react-native'
import { buildOperatorPayload } from '../../features/listing-form/sections/operators/payload'
import { equipmentListingToFormData } from '../../utils/listing-forms/equipmentListingToFormData'
import { partListingToFormData } from '../../utils/listing-forms/partListingToFormData'
import { serviceListingToFormData } from '../../utils/listing-forms/serviceListingToFormData'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

jest.mock('../../store/dialogStore', () => ({
  dialogService: {
    alert: jest.fn(),
    confirm: jest.fn(),
  },
}))
jest.mock('../../components/ui/GovernorateWilayaSelect', () => ({
  GovernorateWilayaSelect: () => null,
}))

describe('Edit Forms WhatsApp Preservation (Spec 4)', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    jest.clearAllMocks()
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
  })

  it('Operator Edit: preserves whatsappEnabled=true in buildOperatorPayload', () => {
    const existingOperator: any = {
      title: 'مشغل رافعة شوكية محترف',
      description: 'خبرة 5 سنوات في الموانئ والمستودعات',
      operatorType: 'OPERATOR',
      experienceYears: '5',
      equipmentTypes: ['FORKLIFT'],
      specializations: ['HEAVY_LIFT'],
      certifications: ['CERT_A'],
      dailyRate: '30',
      hourlyRate: '5',
      currency: 'OMR',
      isPriceNegotiable: true,
      governorateId: 1,
      wilayaId: 10,
      whatsappEnabled: true,
    }

    const payload = buildOperatorPayload({ ...existingOperator, images: [] }, [])
    expect(payload.whatsappEnabled).toBe(true)
  })

  it('Equipment Edit: opening a published ad keeps whatsappEnabled=true', () => {
    const existingListing: any = {
      id: 'eq-999',
      title: 'حفار كوماتسو 2022',
      equipmentType: 'EXCAVATOR',
      dealType: 'SALE',
      price: 25000,
      governorateId: 1,
      wilayaId: 10,
      whatsappEnabled: true,
      images: [{ id: 'img-1', url: 'https://example.com/excavator.jpg' }],
    }

    expect(equipmentListingToFormData(existingListing).whatsappEnabled).toBe(true)
  })

  it('Service Edit: opening a published service keeps whatsappEnabled=true', () => {
    expect(serviceListingToFormData({ id: 'srv-456', whatsappEnabled: true } as never).whatsappEnabled).toBe(true)
  })

  it('Parts Edit: opening a published part keeps whatsappEnabled=true', () => {
    expect(partListingToFormData({ id: 'part-123', whatsappEnabled: true } as never).whatsappEnabled).toBe(true)
  })
})
