import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { logWarn } from '../safeLog'
import {
  MAX_UPLOAD_IMAGE_DIMENSION,
  UPLOAD_IMAGE_JPEG_QUALITY,
  prepareImageForUpload,
  runWithConcurrency,
} from '../imageUpload'

const mockSaveAsync = jest.fn()
const mockRenderAsync = jest.fn()
const mockResize = jest.fn()

jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
  ImageManipulator: {
    manipulate: jest.fn(),
  },
}))

jest.mock('../safeLog', () => ({
  logWarn: jest.fn(),
}))

describe('imageUpload (D-462p)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    const context = {
      resize: mockResize,
      renderAsync: mockRenderAsync,
    }
    mockResize.mockReturnValue(context)
    mockRenderAsync.mockResolvedValue({ saveAsync: mockSaveAsync })
    mockSaveAsync.mockResolvedValue({
      uri: 'file:///cache/resized.jpg',
      width: 1600,
      height: 1200,
    })
    ;(ImageManipulator.manipulate as jest.Mock).mockReturnValue(context)
  })

  describe('prepareImageForUpload', () => {
    it('resizes landscape image with width > 1600 to width: 1600 and saves JPEG at 0.7', async () => {
      const input = {
        uri: 'file:///DCIM/photo.heic',
        width: 4032,
        height: 3024,
        mimeType: 'image/heic',
        fileName: 'IMG_001.HEIC',
      }

      const out = await prepareImageForUpload(input)

      expect(ImageManipulator.manipulate).toHaveBeenCalledWith('file:///DCIM/photo.heic')
      expect(mockResize).toHaveBeenCalledWith({ width: MAX_UPLOAD_IMAGE_DIMENSION })
      expect(mockSaveAsync).toHaveBeenCalledWith({
        compress: UPLOAD_IMAGE_JPEG_QUALITY,
        format: SaveFormat.JPEG,
      })
      expect(out).toEqual({
        ...input,
        uri: 'file:///cache/resized.jpg',
        width: 1600,
        height: 1200,
        mimeType: 'image/jpeg',
        fileName: 'IMG_001.jpg',
      })
    })

    it('resizes portrait image with height > 1600 to height: 1600', async () => {
      await prepareImageForUpload({
        uri: 'file:///DCIM/portrait.jpg',
        width: 1200,
        height: 2400,
      })

      expect(mockResize).toHaveBeenCalledWith({ height: MAX_UPLOAD_IMAGE_DIMENSION })
    })

    it('does NOT resize/upscale when both dimensions are <= 1600, only compresses JPEG', async () => {
      await prepareImageForUpload({
        uri: 'file:///DCIM/small.png',
        width: 800,
        height: 600,
      })

      expect(ImageManipulator.manipulate).toHaveBeenCalledWith('file:///DCIM/small.png')
      expect(mockResize).not.toHaveBeenCalled()
      expect(mockSaveAsync).toHaveBeenCalledWith({
        compress: UPLOAD_IMAGE_JPEG_QUALITY,
        format: SaveFormat.JPEG,
      })
    })

    it('falls back to original image and logs warning when manipulator throws', async () => {
      mockRenderAsync.mockRejectedValueOnce(new Error('Native manipulator crash'))
      const original = {
        uri: 'file:///DCIM/corrupt.jpg',
        width: 3000,
        height: 2000,
        mimeType: 'image/jpeg',
      }

      const out = await prepareImageForUpload(original)

      expect(logWarn).toHaveBeenCalledWith('imageUpload:PrepareImage', expect.any(Error))
      expect(out).toBe(original)
    })

    it('passes through remote http/https URLs untouched without calling manipulator', async () => {
      const remoteStr = 'https://res.cloudinary.com/souqone/image/upload/v1/car.jpg'
      const remoteObj = { uri: 'http://cdn.souqone.om/car2.jpg', width: 4000, height: 3000 }

      await expect(prepareImageForUpload(remoteStr)).resolves.toBe(remoteStr)
      await expect(prepareImageForUpload(remoteObj)).resolves.toBe(remoteObj)
      expect(ImageManipulator.manipulate).not.toHaveBeenCalled()
    })
  })

  describe('runWithConcurrency', () => {
    it('never exceeds limit (max 3 in-flight) and preserves input order when workers finish out of order', async () => {
      const items = [0, 1, 2, 3, 4, 5, 6]
      let active = 0
      let maxActive = 0

      const results = await runWithConcurrency(items, 3, async (item) => {
        active += 1
        maxActive = Math.max(maxActive, active)
        // Reverse delay so later items finish earlier
        await new Promise((resolve) => setTimeout(resolve, (items.length - item) * 5))
        active -= 1
        return `done-${item}`
      })

      expect(maxActive).toBe(3)
      expect(results).toEqual(['done-0', 'done-1', 'done-2', 'done-3', 'done-4', 'done-5', 'done-6'])
    })

    it('stops starting new work after the first rejection and rejects with that error', async () => {
      const started: number[] = []
      const deferreds: Array<{ resolve: (v: number) => void; reject: (e: Error) => void }> = []

      const promise = runWithConcurrency([0, 1, 2, 3, 4, 5], 3, (item) => {
        started.push(item)
        return new Promise<number>((resolve, reject) => {
          deferreds[item] = { resolve, reject }
        })
      })

      // First 3 workers start immediately
      expect(started).toEqual([0, 1, 2])
      const boom = new Error('Upload failed on item 1')
      deferreds[1].reject(boom)

      await expect(promise).rejects.toThrow('Upload failed on item 1')

      // Even if item 0 finishes after rejection, no new work (3, 4, 5) is started
      deferreds[0].resolve(0)
      await Promise.resolve()
      expect(started).toEqual([0, 1, 2])
    })
  })
})
