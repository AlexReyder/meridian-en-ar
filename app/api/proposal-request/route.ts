import { after, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { z } from 'zod'

export const maxDuration = 180

function getString(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === 'string' ? value : ''
}

function getBoolean(formData: FormData, key: string) {
  return getString(formData, key) === 'true'
}

function getJsonStringArray(formData: FormData, key: string): string[] {
  const value = formData.get(key)

  if (typeof value !== 'string' || !value.trim()) return []

  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    return []
  }
}

function getFiles(formData: FormData, key: string): File[] {
  return formData
    .getAll(key)
    .filter(
      (item): item is File =>
        typeof File !== 'undefined' && item instanceof File,
    )
    .filter((file) => file.size > 0)
}

type PayloadUploadFile = {
  data: Buffer
  mimetype: string
  name: string
  size: number
}

type EmailAttachment = {
  filename: string
  content: Buffer
  contentType: string
}

type RequestLocale = 'en' | 'ar'

const MAX_PROPOSAL_FILE_SIZE = 50 * 1024 * 1024
const MAX_PROPOSAL_FILES = 5

const ALLOWED_PROPOSAL_FILE_TYPES = [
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

function normalizeLocale(value: string): RequestLocale {
  return value === 'ar' ? 'ar' : 'en'
}

function getMessages(locale: RequestLocale) {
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
      unsupportedMode: 'وضع غير مدعوم',
      internalError: 'خطأ داخلي في الخادم',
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
    unsupportedMode: 'Unsupported mode',
    internalError: 'Internal server error',
  }
}

function hasAllowedExtension(filename: string) {
  const lower = filename.toLowerCase()
  return ALLOWED_PROPOSAL_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

function validateProposalFile(file: File, locale: RequestLocale) {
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

function createProposalFilesSchema(locale: RequestLocale) {
  const t = getMessages(locale)

  return z
    .array(
      z.custom<File>(
        (value) => typeof File !== 'undefined' && value instanceof File,
        {
          message: t.invalidFile,
        },
      ),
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

function createProposalWizardSchema(locale: RequestLocale) {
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

function createProposalUploadSchema(locale: RequestLocale) {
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

function getFirstZodError(error: z.ZodError, locale: RequestLocale) {
  const flattened = error.flatten()

  const fieldError = Object.values(flattened.fieldErrors).find(
    (messages: unknown) => Array.isArray(messages) && messages.length > 0,
  ) as string[] | undefined

  if (fieldError?.[0]) return fieldError[0]
  if (flattened.formErrors[0]) return flattened.formErrors[0]

  return getMessages(locale).validationFailed
}

async function toPayloadUploadFile(file: File): Promise<PayloadUploadFile> {
  const arrayBuffer = await file.arrayBuffer()

  return {
    data: Buffer.from(arrayBuffer),
    mimetype: file.type || 'application/octet-stream',
    name: file.name,
    size: file.size,
  }
}

function buildWizardEmailText(
  requestId: string | number,
  data: Record<string, unknown>,
) {
  return [
    'Новая заявка на предложение',
    `ID заявки: ${requestId}`,
    '',
    'Режим: wizard',
    `Локаль: ${String(data.locale ?? '')}`,
    '',
    `Имя: ${String(data.name ?? '')}`,
    `Email: ${String(data.email ?? '')}`,
    `Компания: ${String(data.company ?? '')}`,
    `Роль: ${String(data.role ?? '')}`,
    `Регион: ${String(data.region ?? '')}`,
    `Телефон: ${String(data.phone ?? '')}`,
    '',
    `Тип проекта: ${String(data.projectType ?? '')}`,
    `Цель проекта: ${String(data.projectGoal ?? '')}`,
    `Тип команды: ${String(data.teamType ?? '')}`,
    `Название компании / проекта: ${String(data.companyName ?? '')}`,
    `Сайт: ${String(data.website ?? '')}`,
    `Размер команды: ${String(data.teamSize ?? '')}`,
    `Количество ролей: ${String(data.rolesCount ?? '')}`,
    `Количество экранов: ${String(data.screenCount ?? '')}`,
    `Сроки: ${String(data.timeline ?? '')}`,
    `Бюджет: ${String(data.budget ?? '')}`,
    '',
    `Флаги сложности: ${
      Array.isArray(data.complexityFlags) ? data.complexityFlags.join(', ') : ''
    }`,
    `Материалы: ${
      Array.isArray(data.materials) ? data.materials.join(', ') : ''
    }`,
    '',
    `Доп. заметки: ${String(data.briefNotes ?? '')}`,
    `Комментарий: ${String(data.comment ?? '')}`,
    '',
    `Без звонка на старте: ${String(Boolean(data.noCallFirst))}`,
    `Нужен экспертный review: ${String(Boolean(data.expertReview))}`,
    `Нужен NDA: ${String(Boolean(data.nda))}`,
  ].join('\n')
}

function buildUploadEmailText(
  requestId: string | number,
  data: {
    locale: string
    name: string
    email: string
    description: string
    links: string[]
    files: Array<{ filename?: string | null; url?: string | null }>
  },
) {
  return [
    'Новая загрузка материалов',
    `ID заявки: ${requestId}`,
    '',
    'Режим: upload',
    `Локаль: ${data.locale}`,
    '',
    `Имя: ${data.name}`,
    `Email: ${data.email}`,
    '',
    'Описание:',
    data.description,
    '',
    'Ссылки:',
    ...(data.links.length ? data.links : ['—']),
    '',
  ].join('\n')
}

export async function POST(req: Request) {
  const payload = await getPayload({ config })

  try {
    const formData = await req.formData()
    const mode = getString(formData, 'mode')
    const locale = normalizeLocale(getString(formData, 'locale'))

    const proposalFilesSchema = createProposalFilesSchema(locale)
    const proposalWizardSchema = createProposalWizardSchema(locale)
    const proposalUploadSchema = createProposalUploadSchema(locale)

    const files = getFiles(formData, 'files')
    const filesValidation = proposalFilesSchema.safeParse(files)

    if (!filesValidation.success) {
      return NextResponse.json(
        { ok: false, error: getFirstZodError(filesValidation.error, locale) },
        { status: 400 },
      )
    }

    if (mode === 'wizard') {
      const parsed = proposalWizardSchema.safeParse({
        mode: 'wizard',
        locale,

        projectType: getString(formData, 'projectType'),
        projectGoal: getString(formData, 'projectGoal'),
        teamType: getString(formData, 'teamType'),

        companyName: getString(formData, 'companyName'),
        website: getString(formData, 'website'),
        teamSize: getString(formData, 'teamSize'),
        rolesCount: getString(formData, 'rolesCount'),
        screenCount: getString(formData, 'screenCount'),

        complexityFlags: getJsonStringArray(formData, 'complexityFlags'),
        materials: getJsonStringArray(formData, 'materials'),

        timeline: getString(formData, 'timeline'),
        budget: getString(formData, 'budget'),
        briefNotes: getString(formData, 'briefNotes'),

        name: getString(formData, 'name'),
        email: getString(formData, 'email'),
        company: getString(formData, 'company'),
        role: getString(formData, 'role'),
        region: getString(formData, 'region'),
        phone: getString(formData, 'phone'),
        comment: getString(formData, 'comment'),

        noCallFirst: getBoolean(formData, 'noCallFirst'),
        expertReview: getBoolean(formData, 'expertReview'),
        nda: getBoolean(formData, 'nda'),
      })

      if (!parsed.success) {
        return NextResponse.json(
          { ok: false, error: getFirstZodError(parsed.error, locale) },
          { status: 400 },
        )
      }

      const requestDoc = await payload.create({
        collection: 'proposal-requests',
        data: {
          mode: 'wizard',
          locale: parsed.data.locale,
          name: parsed.data.name,
          email: parsed.data.email,
          company: parsed.data.company,
          role: parsed.data.role,
          region: parsed.data.region,
          phone: parsed.data.phone,
          payload: parsed.data,
          links: [],
          files: [],
        },
      })

      after(async () => {
        try {
          const uploadedFileDocs = []
          const emailAttachments: EmailAttachment[] = []

          for (const file of files) {
            const payloadFile = await toPayloadUploadFile(file)

            emailAttachments.push({
              filename: payloadFile.name,
              content: payloadFile.data,
              contentType: payloadFile.mimetype,
            })

            const fileDoc = await payload.create({
              collection: 'proposal-files',
              data: {
                alt: file.name,
                sourceType: 'proposal-upload',
                request: requestDoc.id,
              },
              file: payloadFile,
            })

            uploadedFileDocs.push(fileDoc)
          }

          if (uploadedFileDocs.length) {
            await payload.update({
              collection: 'proposal-requests',
              id: requestDoc.id,
              data: {
                files: uploadedFileDocs.map((fileDoc) => fileDoc.id),
              },
            })
          }

          try {
            await payload.sendEmail({
              to:
                process.env.PROPOSAL_NOTIFICATION_EMAIL ||
                process.env.SMTP_USER ||
                'hello@atelier-meridian.com',
              subject: `[Новая заявка][Бриф][${parsed.data.locale.toUpperCase()}] ${parsed.data.name}`,
              text: buildWizardEmailText(requestDoc.id, parsed.data),
              attachments: emailAttachments,
            })
          } catch (emailError) {
            console.error('Proposal wizard email error:', emailError)
          }
        } catch (backgroundError) {
          console.error('Proposal wizard background processing error:', backgroundError)
        }
      })

      return NextResponse.json({
        ok: true,
        requestId: requestDoc.id,
      })
    }

    if (mode === 'upload') {
      const links = getJsonStringArray(formData, 'links')

      const parsed = proposalUploadSchema.safeParse({
        mode: 'upload',
        locale,
        name: getString(formData, 'name'),
        email: getString(formData, 'email'),
        description: getString(formData, 'description'),
        links,
      })

      if (!parsed.success) {
        return NextResponse.json(
          { ok: false, error: getFirstZodError(parsed.error, locale) },
          { status: 400 },
        )
      }

      const requestDoc = await payload.create({
        collection: 'proposal-requests',
        data: {
          mode: 'upload',
          locale: parsed.data.locale,
          name: parsed.data.name,
          email: parsed.data.email,
          payload: {
            description: parsed.data.description,
          },
          links: parsed.data.links.map((url) => ({ url })),
          files: [],
        },
      })

      after(async () => {
        try {
          const uploadedFileDocs = []
          const emailAttachments: EmailAttachment[] = []

          for (const file of files) {
            const payloadFile = await toPayloadUploadFile(file)

            emailAttachments.push({
              filename: payloadFile.name,
              content: payloadFile.data,
              contentType: payloadFile.mimetype,
            })

            const fileDoc = await payload.create({
              collection: 'proposal-files',
              data: {
                alt: file.name,
                sourceType: 'proposal-upload',
                request: requestDoc.id,
              },
              file: payloadFile,
            })

            uploadedFileDocs.push(fileDoc)
          }

          if (uploadedFileDocs.length) {
            await payload.update({
              collection: 'proposal-requests',
              id: requestDoc.id,
              data: {
                files: uploadedFileDocs.map((fileDoc) => fileDoc.id),
              },
            })
          }

          try {
            await payload.sendEmail({
              to:
                process.env.PROPOSAL_NOTIFICATION_EMAIL ||
                process.env.SMTP_USER ||
                'hello@atelier-meridian.com',
              subject: `[Новая заявка][Материалы][${parsed.data.locale.toUpperCase()}] ${parsed.data.name}`,
              text: buildUploadEmailText(requestDoc.id, {
                locale: parsed.data.locale,
                name: parsed.data.name,
                email: parsed.data.email,
                description: parsed.data.description,
                links: parsed.data.links,
                files: uploadedFileDocs.map((fileDoc) => ({
                  filename: fileDoc.filename,
                  url: fileDoc.url,
                })),
              }),
              attachments: emailAttachments,
            })
          } catch (emailError) {
            console.error('Proposal upload email error:', emailError)
          }
        } catch (backgroundError) {
          console.error('Proposal upload background processing error:', backgroundError)
        }
      })

      return NextResponse.json({
        ok: true,
        requestId: requestDoc.id,
      })
    }

    return NextResponse.json(
      { ok: false, error: getMessages(locale).unsupportedMode },
      { status: 400 },
    )
  } catch (error) {
    console.error('Proposal request route error:', error)

    return NextResponse.json(
      { ok: false, error: getMessages('en').internalError },
      { status: 500 },
    )
  }
}