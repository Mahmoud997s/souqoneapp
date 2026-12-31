/** Where a file is, on a server or on this device, rather than words a person typed. */
export const isAddress = (value: string): boolean => /^(https?:\/\/|file:|content:|ph:|\/)/i.test(value)
