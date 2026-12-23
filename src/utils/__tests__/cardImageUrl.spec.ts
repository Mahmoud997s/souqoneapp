import { cardImageUrl } from '../cardImageUrl'

const BASE = 'https://res.cloudinary.com/souqone/image/upload'

describe('cardImageUrl', () => {
  it('asks Cloudinary for the size the card draws', () => {
    expect(cardImageUrl(`${BASE}/v1712/cars/a.jpg`, 'large')).toBe(`${BASE}/w_800,f_auto,q_auto/v1712/cars/a.jpg`)
    expect(cardImageUrl(`${BASE}/v1712/people/a.jpg`, 'avatar')).toBe(`${BASE}/w_96,f_auto,q_auto/v1712/people/a.jpg`)
  })

  it.each([
    ['another host', 'https://lh3.googleusercontent.com/a/photo=s96-c'],
    ['a look-alike host', 'https://res.cloudinary.com.example.com/souqone/image/upload/v1/a.jpg'],
    ['a size already asked for', `${BASE}/w_400,f_auto,q_auto/v1712/cars/a.jpg`],
    ['one parameter already', `${BASE}/c_fill/v1712/cars/a.jpg`],
    ['no address', ''],
  ])('leaves %s as it is', (_case, url) => {
    expect(cardImageUrl(url, 'large')).toBe(url)
  })

  it('does not take a folder with an underscore for a size', () => {
    expect(cardImageUrl(`${BASE}/car_photos/a.jpg`, 'large')).toBe(`${BASE}/w_800,f_auto,q_auto/car_photos/a.jpg`)
  })
})
