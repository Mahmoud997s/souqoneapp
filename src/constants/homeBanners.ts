interface BannerPerson {
  image: number
  /** Width over height. */
  ratio: number
}

export interface HomeBanner {
  id: 'post' | 'operator' | 'services' | 'equipment'
  title: string
  text: string
  action: string
  route: string
  /** What the page opens filtered by. */
  filters?: Record<string, string>
  /** Behind the words: a drawing in the brand's colour, with the rings round the person. */
  scene: number
  person: BannerPerson
  /** A guest signs in first, then goes on to the page. */
  needsAccount?: boolean
  /** The page opens on the home's place, when it is known. */
  nearby?: boolean
}

export const HOME_BANNERS: readonly HomeBanner[] = [
  {
    id: 'post',
    title: 'أضف إعلانك مجاناً',
    text: 'وصول سريع لآلاف المشترين في عُمان',
    action: 'أضف الآن',
    route: '/(modals)/post-category',
    scene: require('../../assets/images/home/banners/post-scene.webp'),
    person: { image: require('../../assets/images/home/banners/post-person.webp'), ratio: 323 / 384 },
    needsAccount: true,
  },
  {
    id: 'operator',
    title: 'سجّل كمشغّل معدات',
    text: 'اعرض خبرتك واستقبل عروض العمل',
    action: 'سجّل الآن',
    route: '/equipment/operators/add',
    scene: require('../../assets/images/home/banners/operator-scene.webp'),
    person: { image: require('../../assets/images/home/banners/operator-person.webp'), ratio: 331 / 384 },
    needsAccount: true,
  },
  {
    id: 'services',
    title: 'خدمات قريبة منك',
    text: 'ورش وصيانة وفحص حسب موقعك',
    action: 'تصفح',
    route: '/services/browse',
    scene: require('../../assets/images/home/banners/services-scene.webp'),
    person: { image: require('../../assets/images/home/banners/services-person.webp'), ratio: 317 / 384 },
    nearby: true,
  },
  {
    id: 'equipment',
    title: 'محتاج معدة لمشروعك؟',
    text: 'حفارات ورافعات للإيجار',
    action: 'تصفح',
    route: '/equipment/browse',
    filters: { dealType: 'RENTAL' },
    scene: require('../../assets/images/home/banners/equipment-scene.webp'),
    person: { image: require('../../assets/images/home/banners/equipment-person.webp'), ratio: 258 / 384 },
  },
]
