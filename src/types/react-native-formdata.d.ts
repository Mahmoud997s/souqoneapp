export interface RNFilePart {
  uri: string
  name: string
  type: string
}

declare global {
  interface FormData {
    append(name: string, value: RNFilePart): void
  }
}
