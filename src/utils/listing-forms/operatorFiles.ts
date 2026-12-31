import type { OperatorPhoto } from '../../types/operatorForm.types'
import { resolveUploadUrl } from '../uploadUrl'

/** A licence is held as words, or as the address of its picture. */
const isAddress = (value: string) => value.startsWith('http') || value.startsWith('/')

const uploaded = (address: string): OperatorPhoto => ({ uri: resolveUploadUrl(address) ?? address, uploadedUrl: address })

/** The pictures and written licences of a card, from the addresses and words it was saved with. */
export function operatorFiles(portrait: string | null | undefined, certifications: readonly string[]) {
  return {
    certifications: certifications.filter((licence) => !isAddress(licence)),
    images: [
      ...(portrait ? [{ ...uploaded(portrait), isPortrait: true }] : []),
      ...certifications.filter(isAddress).map(uploaded),
    ],
  }
}
