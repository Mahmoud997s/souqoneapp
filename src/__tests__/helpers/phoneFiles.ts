/** Stands in for the expo-file-system module: every picked photo is on the phone unless its name says `lost`. */
export const expoFileSystem = {
  File: jest.fn((uri: string) => ({ exists: !uri.includes('lost') })),
}
