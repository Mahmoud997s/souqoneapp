import { Config } from '../constants/config'
import { resolveUploadUrl } from './uploadUrl'

describe('resolveUploadUrl', () => {
  it.each([
    'https://res.cloudinary.com/demo/image/upload/a.jpg',
    'http://example.test/a.jpg',
    'file:///data/a.jpg',
    'content://media/external/images/1',
  ])('keeps the full address %s', (url) => {
    expect(resolveUploadUrl(url)).toBe(url)
  })

  it.each(['/uploads/a.jpg', 'uploads/a.jpg'])('serves the path %s from the server root, without the API prefix', (path) => {
    expect(resolveUploadUrl(path)).toBe(`${Config.socketUrl}/uploads/a.jpg`)
  })

  it.each([null, undefined, ''])('has no address for %p', (url) => {
    expect(resolveUploadUrl(url)).toBeNull()
  })
})
