import { z } from 'zod'

export const MAX_PROPOSAL_FILE_SIZE = 50 * 1024 * 1024
export const MAX_PROPOSAL_FILES = 5

export const ALLOWED_PROPOSAL_FILE_TYPES = [
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/x-cfb',
  'text/plain',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const

const ALLOWED_PROPOSAL_EXTENSIONS = [
  '.pdf',
  '.zip',
  '.doc',
  '.docx',
  '.txt',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
] as const

type ProposalLocale = 'en' | 'ar'

function isFile(value: unknown): value is File {
  return typeof globalThis.File !== 'undefined' && value instanceof globalThis.File
}

function hasAllowedExtension(filename: string) {
  const lower = filename.toLowerCase()
  return ALLOWED_PROPOSAL_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

function getMessages(locale: ProposalLocale) {
  if (locale === 'ar') {
    return {
      fileTooLarge: 'الملف كبير جداً',
      unsupportedFileType: 'نوع الملف غير مدعوم',
      invalidFile: 'ملف غير صالح',
      maxFiles: `يمكن رفع ${MAX_PROPOSAL_FILES} ملفات كحد أقصى`,
      projectTypeRequired: 'اختر نوع المشروع',
      projectGoalRequired: 'اختر هدف المشروع',
      teamTypeRequired: 'اختر نوع الفريق',
      nameRequired: 'أدخل اسمك',
      emailRequired: 'أدخل البريد الإلكتروني',
      emailInvalid: 'أدخل بريداً إلكترونياً صحيحاً',
      descriptionRequired: 'أضف وصفاً',
      invalidUrl: 'يجب أن يكون كل رابط URL صحيحاً',
      validationFailed: 'فشل التحقق من البيانات',
    }
  }

  return {
    fileTooLarge: 'File is too large',
    unsupportedFileType: 'Unsupported file type',
    invalidFile: 'Invalid file',
    maxFiles: `Maximum ${MAX_PROPOSAL_FILES} files allowed`,
    projectTypeRequired: 'Select project type',
    projectGoalRequired: 'Select project goal',
    teamTypeRequired: 'Select team type',
    nameRequired: 'Enter your name',
    emailRequired: 'Enter email',
    emailInvalid: 'Enter a valid email',
    descriptionRequired: 'Add a description',
    invalidUrl: 'Each link must be a valid URL',
    validationFailed: 'Validation failed',
  }
}

export function validateProposalFile(file: File, locale: ProposalLocale = 'en') {
  const t = getMessages(locale)

  if (file.size > MAX_PROPOSAL_FILE_SIZE) {
    return t.fileTooLarge
  }

  const isAllowedMime = ALLOWED_PROPOSAL_FILE_TYPES.includes(
    file.type as (typeof ALLOWED_PROPOSAL_FILE_TYPES)[number],
  )

  const isAllowedByExtension = hasAllowedExtension(file.name)

  if (!isAllowedMime && !isAllowedByExtension) {
    return t.unsupportedFileType
  }

  return null
}

export function createProposalFilesSchema(locale: ProposalLocale = 'en') {
  const t = getMessages(locale)

  return z
    .array(
      z.custom<File>((value) => isFile(value), {
        message: t.invalidFile,
      }),
    )
    .max(MAX_PROPOSAL_FILES, t.maxFiles)
    .superRefine((files, ctx) => {
      files.forEach((file, index) => {
        const error = validateProposalFile(file, locale)

        if (error) {
          ctx.addIssue({
            code: 'custom',
            message: `${file.name}: ${error}`,
            path: [index],
          })
        }
      })
    })
}

export const proposalFilesSchema = createProposalFilesSchema('en')

export function createProposalWizardSchema(locale: ProposalLocale) {
  const t = getMessages(locale)

  return z.object({
    mode: z.literal('wizard'),
    locale: z.enum(['en', 'ar']),

    projectType: z.string().min(1, t.projectTypeRequired),
    projectGoal: z.string().min(1, t.projectGoalRequired),
    teamType: z.string().min(1, t.teamTypeRequired),

    companyName: z.string().optional(),
    website: z.string().trim().optional().or(z.literal('')),
    teamSize: z.string().optional(),
    rolesCount: z.string().optional(),
    screenCount: z.string().optional(),

    complexityFlags: z.array(z.string()).default([]),
    materials: z.array(z.string()).default([]),

    timeline: z.string().optional(),
    budget: z.string().optional(),
    briefNotes: z.string().optional(),

    name: z.string().min(1, t.nameRequired),
    email: z.string().min(1, t.emailRequired).email(t.emailInvalid),
    company: z.string().optional(),
    role: z.string().optional(),
    region: z.string().optional(),
    phone: z.string().optional(),
    comment: z.string().optional(),

    noCallFirst: z.boolean().optional(),
    expertReview: z.boolean().optional(),
    nda: z.boolean().optional(),
  })
}

export function createProposalUploadSchema(locale: ProposalLocale) {
  const t = getMessages(locale)

  return z.object({
    mode: z.literal('upload'),
    locale: z.enum(['en', 'ar']),

    name: z.string().min(1, t.nameRequired),
    email: z.string().min(1, t.emailRequired).email(t.emailInvalid),
    description: z.string().min(1, t.descriptionRequired),
    links: z.array(z.string().url(t.invalidUrl)).default([]),
  })
}

export const proposalWizardSchema = createProposalWizardSchema('en')
export const proposalUploadSchema = createProposalUploadSchema('en')

export function getFirstZodError(error: z.ZodError, locale: ProposalLocale = 'en') {
  const flattened = error.flatten()

  const fieldError = Object.values(flattened.fieldErrors).find(
    (messages: unknown) => Array.isArray(messages) && messages.length > 0,
  ) as string[] | undefined

  if (fieldError?.[0]) return fieldError[0]
  if (flattened.formErrors[0]) return flattened.formErrors[0]

  return getMessages(locale).validationFailed
}