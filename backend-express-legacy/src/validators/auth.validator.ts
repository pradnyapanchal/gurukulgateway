import { z } from 'zod'

const password = z.string().min(8, 'At least 8 characters').max(128)
export const indianMobile = z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
const email = z.email().trim().toLowerCase()

/** Strict version for sign-up: trims first, then checks the format, with a plain-language message. */
export const emailField = z.string().trim().toLowerCase().max(254, 'Email is too long').pipe(z.email({ error: 'Enter a valid email address' }))
const strongPassword = z.string().min(8, 'At least 8 characters').max(128, 'At most 128 characters')
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Use at least one letter and one number')

export const CLASS_OPTIONS = ['Playgroup', 'Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)] as const

export const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  classApplying: z.enum(CLASS_OPTIONS),
  email, phone: indianMobile, password, confirmPassword: z.string(),
  consent: z.literal(true, { error: 'Please accept the terms and privacy policy' }),
}).refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })

export const loginSchema = z.object({ email, password: z.string().min(1).max(128), portal: z.enum(['owner']).optional() })

export const schoolRegistrationSchema = z.object({
  schoolName: z.string().trim().min(2).max(160),
  schoolType: z.enum(['Day School', 'Boarding School', 'Play School']),
  schoolEmail: email, schoolPhone: indianMobile,
  website: z.url().optional().or(z.literal('')),
  ownerName: z.string().trim().min(2).max(100),
  ownerEmail: email, ownerPhone: indianMobile,
  state: z.string().trim().min(2), city: z.string().trim().min(2),
  locality: z.string().trim().max(100).optional(), address: z.string().trim().min(5).max(300),
  password, confirmPassword: z.string(),
  consent: z.literal(true, { error: 'Please accept the terms and privacy policy' }),
}).refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })

/** School owner sign-up. The email must carry a proof (a signed token) from the email-code step, and the captcha must be solved. */
export const ownerSignupSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name').max(60),
  lastName: z.string().trim().min(1, 'Enter your last name').max(60),
  ownerEmail: emailField,
  ownerPhone: indianMobile,
  state: z.string().trim().min(2, 'Select your state').max(60),
  city: z.string().trim().min(2, 'Enter your city').max(80),
  password: strongPassword,
  confirmPassword: z.string(),
  schoolName: z.string().trim().min(2, 'Enter the school name').max(160),
  schoolType: z.enum(['Day School', 'Boarding School', 'Play School'], { error: 'Select the school type' }),
  address: z.string().trim().max(300).optional(),
  captchaId: z.string().min(10).max(64),
  captchaText: z.string().trim().min(3, 'Type the characters shown in the image').max(12),
  emailProof: z.string().min(20, 'Please verify your email address').max(2000),
  consent: z.literal(true, { error: 'Please accept the terms and conditions' }),
}).refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })

export const adminUserPatch = z.object({
  firstName: z.string().trim().min(1).max(60).optional(),
  lastName: z.string().trim().min(1).max(60).optional(),
  phone: indianMobile.optional(),
  status: z.enum(['active', 'suspended']).optional(),
}).refine((v) => Object.keys(v).length > 0, { message: 'Send at least one field' })

export const reasonBody = z.object({ reason: z.string().trim().min(3).max(500) })
export const schoolStatusBody = z.object({ status: z.enum(['approved', 'suspended', 'archived']) })

export const optionalReasonBody = z.object({ reason: z.string().trim().max(500).optional() })

export const listingReviewBody = z.object({ decision: z.enum(['approved', 'rejected', 'info_requested']), note: z.string().trim().max(500).optional() })

export const photoReviewBody = z.object({ decision: z.enum(['approved', 'rejected']), note: z.string().trim().max(300).optional() })
