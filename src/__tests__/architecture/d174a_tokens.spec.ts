import { CardSystem } from '../../constants/cardSystem'

describe('D-174a Token Deduplication (Value-Equality)', () => {
  describe('Value-equality of migrated literals to tokens', () => {
    it('CardSystem.glass capsule tokens equal exact old literals from glassSupport.tsx', () => {
      expect(CardSystem.glass.capsuleTint).toBe('rgba(238, 242, 245, 0.55)')
      expect(CardSystem.glass.capsuleBlurWashBg).toBe('rgba(238, 242, 245, 0.82)')
      expect(CardSystem.glass.capsuleBorderColor).toBe('rgba(229, 231, 235, 0.90)')
    })

    it('CardSystem.glass verified badge token equals exact old literal from VerifiedBadge.tsx', () => {
      expect(CardSystem.glass.verifiedBadgeDarkBorderColor).toBe('rgba(0, 156, 181, 0.35)')
    })

  })
})
