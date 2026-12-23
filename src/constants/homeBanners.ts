export interface HomeBanner {
  id: 'post' | 'operator' | 'services'
  title: string
  text: string
  action: string
  route: string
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
    needsAccount: true,
  },
  {
    id: 'operator',
    title: 'سجّل كمشغّل معدات',
    text: 'اعرض خبرتك واستقبل عروض العمل',
    action: 'سجّل الآن',
    route: '/equipment/operators/add',
    needsAccount: true,
  },
  {
    id: 'services',
    title: 'خدمات قريبة منك',
    text: 'ورش وصيانة وفحص حسب موقعك',
    action: 'تصفح',
    route: '/services/browse',
    nearby: true,
  },
]
