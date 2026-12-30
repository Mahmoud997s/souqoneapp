import React, { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import { EditProfileAvatar } from '../../../components/profile/EditProfileAvatar'
import { AppButton } from '../../../components/ui/AppButton'
import { GlassActionSheet } from '../../../components/ui/GlassActionSheet'
import { Spacing } from '../../../constants/spacing'
import { useEditProfile } from '../../../hooks/useEditProfile'
import type { ActionSheetOption } from '../../../store/toastStore'
import { AuthScreenShell } from '../../auth/components/AuthScreenShell'
import { ContactCard, IdentityCard, PlaceCard } from '../components/EditProfileCards'

const Avatar = memo(EditProfileAvatar)

export function EditProfilePage() {
  const form = useEditProfile()

  const avatarOptions: ActionSheetOption[] = [
    { text: 'التقاط صورة', icon: 'camera-outline', onPress: form.pickFromCamera, testID: 'avatar-option-camera' },
    { text: 'اختيار من المعرض', icon: 'images-outline', onPress: form.pickFromGallery, testID: 'avatar-option-gallery' },
  ]
  if (form.displayAvatar) {
    avatarOptions.push({
      text: 'حذف الصورة',
      icon: 'trash-outline',
      style: 'destructive',
      onPress: form.handleDeleteAvatar,
      testID: 'avatar-option-delete',
    })
  }

  return (
    <>
      <AuthScreenShell
        testID="edit-profile"
        topBarTitle="تعديل الملف الشخصي"
        onBackPress={form.handleBackPress}
        pinnedFooter={
          <AppButton testID="edit-profile-save-btn" title="حفظ التعديلات" onPress={form.handleSave} loading={form.loading} />
        }
      >
        <View style={s.body}>
          <Avatar displayAvatar={form.displayAvatar} onPress={form.handlePickImage} letter={form.displayName.trim().charAt(0)} />
          <IdentityCard
            displayName={form.displayName}
            bio={form.bio}
            displayNameError={form.errors.displayName}
            bioError={form.errors.bio}
            onChange={form.change}
          />
          <ContactCard
            phone={form.phone}
            phoneError={form.errors.phone}
            email={form.email}
            password={form.passwordStep?.value}
            passwordMessage={form.passwordStep?.message}
            onPasswordChange={form.passwordStep?.onChange}
            onChange={form.change}
          />
          <PlaceCard
            governorateId={form.governorateId}
            wilayaId={form.wilayaId}
            governorateName={form.governorateName}
            wilayaName={form.wilayaName}
            wilayaError={form.errors.wilaya}
            onChange={form.changePlace}
          />
        </View>
      </AuthScreenShell>

      <GlassActionSheet
        visible={form.showAvatarSheet}
        title="الصورة الشخصية"
        testID="avatar-action-sheet"
        onClose={() => form.setShowAvatarSheet(false)}
        options={avatarOptions}
      />
    </>
  )
}

const s = StyleSheet.create({
  body: { width: '100%', gap: Spacing.space3 },
})
