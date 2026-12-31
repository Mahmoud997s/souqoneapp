import React from 'react'
import { render, fireEvent, cleanup, screen, act } from '@testing-library/react-native'
import { PartStep2Images } from '../../components/parts/wizard/PartStep2Images'
import { ServiceStep2Images } from '../../components/services/wizard/ServiceStep2Images'

jest.mock('expo-image', () => ({
  Image: 'Image',
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}))

jest.mock('../../components/navigation/glassSupport', () => ({
  GlassSurface: ({ children }: any) => children ?? null,
  useGlassSupport: () => ({
    canUseLiquidGlass: false,
    canUseBlur: false,
    tier: 'fallback',
    reduceTransparency: false,
  }),
}))

describe('D-330 Commit 1: Shared WizardImagesStep & Set-as-Main across the wizard verticals', () => {
  afterEach(async () => {
    await cleanup()
  })
  const assertMaxLimit = async (Comp: React.ComponentType<any>, limit: number, allowed: string) => {
    const imgs = Array.from({ length: limit }, (_, i) => ({ uri: `file://img-${i}.jpg` }))
    const { getByText, toJSON } = await render(
      <Comp
        images={imgs}
        existingImages={[]}
        errors={{}}
        isUploading={false}
        onPickImages={jest.fn()}
        onRemoveNewImage={jest.fn()}
        onRemoveExistingImage={jest.fn()}
        onMakePrimaryNew={jest.fn()}
        onMakePrimaryExisting={jest.fn()}
      />
    )
    if (!toJSON()) throw new Error('Empty render tree')
    expect(getByText(`تم اختيار ${limit} من ${allowed} مسموحة`)).toBeTruthy()
  }

  it('enforces max 10 limit for PartStep2Images', () => assertMaxLimit(PartStep2Images, 10, '10 صور'))
  it('enforces max 10 limit for ServiceStep2Images', () => assertMaxLimit(ServiceStep2Images, 10, '10 صور'))
})
