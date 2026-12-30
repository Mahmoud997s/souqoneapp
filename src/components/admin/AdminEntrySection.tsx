import React from 'react'
import { useRouter } from 'expo-router'
import { ListCard } from '../ui/ListCard'
import { ListRow } from '../ui/ListRow'
import { useAdminOpenReportCount } from '../../hooks/useAdminModeration'
import { isAdmin, isStaff } from '../../utils/adminRole'

interface AdminEntrySectionProps {
  userRole?: string | null
}

export function AdminEntrySection({ userRole }: AdminEntrySectionProps) {
  if (!isStaff(userRole)) {
    return null
  }
  return <AdminEntrySectionContent admin={isAdmin(userRole)} />
}

function AdminEntrySectionContent({ admin }: { admin: boolean }) {
  const router = useRouter()
  const { data: openCount } = useAdminOpenReportCount(true)

  return (
    <ListCard testID="admin-entry-section" title="الإدارة والإشراف" icon="shield-checkmark-outline">
      <ListRow
        testID="admin-entry-reports-row"
        icon="flag-outline"
        title="البلاغات والمراجعة"
        value={typeof openCount === 'number' && openCount > 0 ? openCount : undefined}
        valueTestID="admin-entry-open-count-badge"
        onPress={() => router.push('/admin/reports' as never)}
      />
      {admin ? (
        <ListRow
          testID="admin-entry-banned-terms-row"
          icon="ban-outline"
          title="الكلمات المحظورة"
          onPress={() => router.push('/admin/banned-terms' as never)}
        />
      ) : null}
    </ListCard>
  )
}
