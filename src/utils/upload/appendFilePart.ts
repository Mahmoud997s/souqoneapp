import type { RNFilePart } from '../../types/react-native-formdata'

export type { RNFilePart }

/**
 * Appends a React Native multipart file descriptor (`{ uri, name, type }`)
 * to a FormData instance with strict typing.
 */
export function appendFilePart(
  formData: FormData,
  fieldName: string,
  file: RNFilePart
): void {
  formData.append(fieldName, file)
}
