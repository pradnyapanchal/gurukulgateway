export interface CounsellingValues {
  name: string
  phone: string
  email: string
  classLevel: string
}

export type CounsellingErrors = Partial<Record<keyof CounsellingValues, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Strips spaces, dashes and a leading +91 / 0 so only the 10 digits remain. */
export function normalizeIndianPhone(raw: string): string {
  return raw.replace(/[\s-]/g, '').replace(/^(\+?91|0)/, '')
}

export function validateCounselling(values: CounsellingValues): CounsellingErrors {
  const errors: CounsellingErrors = {}
  if (values.name.trim().length < 2) errors.name = 'Please enter your full name.'
  if (!/^[6-9]\d{9}$/.test(normalizeIndianPhone(values.phone))) errors.phone = 'Enter a valid 10-digit mobile number.'
  if (!EMAIL.test(values.email.trim())) errors.email = 'Enter a valid email address.'
  if (values.classLevel === '') errors.classLevel = 'Please select a class.'
  return errors
}

export interface EnquiryValues {
  name: string
  phone: string
}

export type EnquiryErrors = Partial<Record<keyof EnquiryValues, string>>

export function validateEnquiry(values: EnquiryValues): EnquiryErrors {
  const errors: EnquiryErrors = {}
  if (values.name.trim().length < 2) errors.name = 'Please enter your name.'
  if (!/^[6-9]\d{9}$/.test(normalizeIndianPhone(values.phone))) errors.phone = 'Enter a valid 10-digit mobile number.'
  return errors
}
