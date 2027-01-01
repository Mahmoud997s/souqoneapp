export interface HomeBrandLogo {
  /** The server's name for the brand. */
  slug: string
  image: number
  /** The file as the box shows it. Most files keep a clear margin around the logo, so they are drawn larger than it. */
  width: number
  height: number
}

/** The car brands of the home, in the order and at the sizes they are drawn. */
export const HOME_BRANDS: readonly HomeBrandLogo[] = [
  { slug: 'toyota', image: require('../../assets/images/brands/toyota.png'), width: 46, height: 34 },
  { slug: 'nissan', image: require('../../assets/images/brands/nissan.png'), width: 46, height: 34 },
  { slug: 'lexus', image: require('../../assets/images/brands/lexus.png'), width: 46, height: 34 },
  { slug: 'mercedes-benz', image: require('../../assets/images/brands/mercedes-benz.png'), width: 51, height: 38 },
  { slug: 'bmw', image: require('../../assets/images/brands/bmw.png'), width: 51, height: 38 },
  { slug: 'hyundai', image: require('../../assets/images/brands/hyundai.png'), width: 46, height: 34 },
  { slug: 'kia', image: require('../../assets/images/brands/kia.png'), width: 60, height: 34 },
  { slug: 'ford', image: require('../../assets/images/brands/ford.png'), width: 46, height: 34 },
  { slug: 'honda', image: require('../../assets/images/brands/honda.png'), width: 53, height: 40 },
  { slug: 'land-rover', image: require('../../assets/images/brands/land-rover.png'), width: 46, height: 34 },
  { slug: 'mitsubishi', image: require('../../assets/images/brands/mitsubishi.png'), width: 48, height: 36 },
  { slug: 'jeep', image: require('../../assets/images/brands/jeep.png'), width: 46, height: 34 },
]
