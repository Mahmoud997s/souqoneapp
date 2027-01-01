import { uploadsApi } from '../../../api/uploads'
import { uploadPhotos } from './uploadPhotos'

jest.mock('expo-file-system', () => jest.requireActual('../../../__tests__/helpers/phoneFiles').expoFileSystem)

jest.mock('../../../api/uploads', () => ({ uploadsApi: { single: jest.fn() } }))

const single = uploadsApi.single as jest.Mock
const answer = (name: string) => Promise.resolve({ data: { url: `https://files/${name}` } })
const quiet = { filePrefix: 'car', onUploaded: jest.fn(), onProgress: jest.fn() }

describe('uploadPhotos', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    let sent = 0
    single.mockImplementation(() => answer(`new-${++sent}`))
  })

  it('gives every photo a URL in order and sends only those that have none', async () => {
    const urls = await uploadPhotos(
      [{ uri: 'file://a.jpg' }, { uri: 'https://files/remote' }, { uri: 'file://b.jpg', uploadedUrl: 'https://files/b' }],
      quiet,
    )

    expect(urls).toEqual(['https://files/new-1', 'https://files/remote', 'https://files/b'])
    expect(single).toHaveBeenCalledTimes(1)
    expect(quiet.onProgress).toHaveBeenLastCalledWith(1, 1)
  })

  it('keeps what did upload when one fails, and reports the failure after the rest have ended', async () => {
    const failure = new Error('network')
    let finishSecond = () => {}
    single
      .mockImplementationOnce(() => Promise.reject(failure))
      .mockImplementationOnce(() => new Promise((resolve) => (finishSecond = () => resolve(answer('second')))))
    const onUploaded = jest.fn()

    const outcome = uploadPhotos([{ uri: 'file://a.jpg' }, { uri: 'file://b.jpg' }], { ...quiet, onUploaded })
    const rejected = expect(outcome).rejects.toBe(failure)
    await new Promise((resolve) => setTimeout(resolve, 0))
    finishSecond()

    await rejected
    expect(onUploaded.mock.calls).toEqual([['file://b.jpg', 'https://files/second']])
  })

  it('treats an answer without a URL as a failed upload, not as a photo to leave out', async () => {
    single.mockResolvedValueOnce({ data: {} })

    await expect(uploadPhotos([{ uri: 'file://a.jpg' }], quiet)).rejects.toThrow('without a URL')
  })

  it('names a photo whose file is gone from the phone, before anything is sent', async () => {
    const photos = [{ uri: 'file://kept.jpg', uploadedUrl: 'https://files/kept' }, { uri: 'file://new.jpg' }, { uri: 'file://lost.jpg' }]

    await expect(uploadPhotos(photos, quiet)).rejects.toThrow('الصورة رقم 3')
    expect(single).not.toHaveBeenCalled()
  })
})
