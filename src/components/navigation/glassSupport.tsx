/** The glass surface and the hook that says which glass this device can draw, in one import. */
import { useGlassSupport as _useGlassSupport } from './glassCapability'
import { GlassSurface as _GlassSurface } from './GlassSurface'

export type { GlassSupport } from './glassCapability'

export const useGlassSupport = _useGlassSupport
export const GlassSurface = _GlassSurface
