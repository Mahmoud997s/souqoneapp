import { SheetFrame } from '../../../components/ui/SheetFrame'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { PreviewCard } from './PreviewCard'

interface PreviewSheetProps {
  item: UnifiedCardItem
  title: string
  isOpen: boolean
  onClose: () => void
}

/** The ad as people will see it, over the form. */
export function PreviewSheet({ item, title, isOpen, onClose }: PreviewSheetProps) {
  return (
    <SheetFrame testID="preview" isForm isOpen={isOpen} title={title} closeLabel="إغلاق" onClose={onClose}>
      <PreviewCard item={item} />
    </SheetFrame>
  )
}
