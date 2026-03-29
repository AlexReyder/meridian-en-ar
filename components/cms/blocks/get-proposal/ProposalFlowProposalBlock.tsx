'use client'

import { useState, type ChangeEvent } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpLeft,
  ArrowUpRight,
  Check,
  Clock,
  FileText,
  Home,
  Layers,
  Link as LinkIcon,
  Target,
  Upload,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  getHrefForPageKey,
  isRTL,
  type Locale,
  type PageKey,
} from '@/lib/routes'
import { cn } from '@/lib/utils'

type CopyItem = {
  key?: string | null
  value?: string | null
}

type TextOption = {
  value?: string | null
  label?: string | null
}

type TextOptionWithDescription = TextOption & {
  description?: string | null
}

type ProcessStep = {
  icon?: 'target' | 'users' | 'layers' | 'arrowUpRight' | 'arrowUpLeft' | null
  title?: string | null
  description?: string | null
}

type SuccessStep = {
  number?: string | null
  title?: string | null
  description?: string | null
}

type SupportPoint = {
  label?: string | null
}

type ProposalFlowProposalBlockData = {
  introCopy?: CopyItem[] | null
  introProcessSteps?: ProcessStep[] | null

  wizardCopy?: CopyItem[] | null
  wizardStepLabels?: { value?: string | null }[] | null

  projectTypes?: TextOptionWithDescription[] | null
  projectGoals?: TextOption[] | null
  teamTypes?: TextOption[] | null
  complexityFlags?: { value?: string | null }[] | null
  materialsOptions?: TextOption[] | null
  timelineOptions?: TextOption[] | null
  budgetOptions?: TextOption[] | null
  summaryResults?: { value?: string | null }[] | null

  uploadCopy?: CopyItem[] | null

  successCopy?: CopyItem[] | null
  successHomePageKey?: PageKey | null
  successPricingPageKey?: PageKey | null
  successSteps?: SuccessStep[] | null
  supportPoints?: SupportPoint[] | null
}

type Props = {
  block: ProposalFlowProposalBlockData
  locale: Locale
}

type ViewState = 'intro' | 'wizard' | 'upload' | 'success'

type WizardData = {
  projectType?: string
  projectGoal?: string
  teamType?: string

  teamField1?: string
  teamField2?: string
  teamField3?: string

  rolesCount?: string
  screenCount?: string
  complexityFlags: string[]

  materials: string[]
  uploadedFiles: File[]

  timeline?: string
  budget?: string

  name?: string
  email?: string
  company?: string
  role?: string
  region?: string
  phone?: string
  comment?: string

  noCallFirst?: boolean
  expertReview?: boolean
  nda?: boolean
}

const PROCESS_ICONS: Record<string, LucideIcon> = {
  target: Target,
  users: Users,
  layers: Layers,
  arrowUpRight: ArrowUpRight,
  arrowUpLeft: ArrowUpLeft,
}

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

function getCopyValue(
  items: CopyItem[] | null | undefined,
  key: string,
  fallback = '',
) {
  return items?.find((item) => item?.key === key)?.value ?? fallback
}

function appendString(formData: FormData, key: string, value?: string | null) {
  formData.append(key, value ?? '')
}

function appendBoolean(formData: FormData, key: string, value?: boolean) {
  formData.append(key, value ? 'true' : 'false')
}

function appendJsonArray(formData: FormData, key: string, value: string[]) {
  formData.append(key, JSON.stringify(value))
}

function getOptionLabel(
  options:
    | (TextOption | TextOptionWithDescription | { value?: string | null })[]
    | null
    | undefined,
  value?: string,
) {
  if (!value) return null
  const found = options?.find((item) => item?.value === value)
  if (!found) return null
  return 'label' in found ? found.label ?? null : found.value ?? null
}

function getMessages(locale: Locale) {
  if (locale === 'ar') {
    return {
      projectType: 'اختر نوع المشروع',
      projectGoal: 'اختر هدف المشروع',
      teamType: 'اختر نوع الفريق',
      rolesCount: 'أدخل عدد الأدوار',
      screenCount: 'أدخل عدد الشاشات',
      materials: 'حدد المواد المتوفرة',
      timeline: 'اختر الإطار الزمني',
      budget: 'اختر الميزانية',
      name: 'أدخل اسمك',
      email: 'أدخل البريد الإلكتروني',
      emailInvalid: 'أدخل بريداً إلكترونياً صحيحاً',
      description: 'أضف وصفاً',
      invalidUrl: 'يجب أن يكون كل رابط URL صحيحاً',
      submitWizardFailed: 'تعذر إرسال الطلب',
      submitUploadFailed: 'تعذر إرسال المواد',
      fileTooLarge: 'الملف كبير جداً',
      invalidFile: 'ملف غير صالح',
      unsupportedFileType: 'نوع الملف غير مدعوم',
      maxFiles: `يمكن رفع ${MAX_PROPOSAL_FILES} ملفات كحد أقصى`,
    }
  }

  return {
    projectType: 'Select project type',
    projectGoal: 'Select project goal',
    teamType: 'Select team type',
    rolesCount: 'Enter roles count',
    screenCount: 'Enter screen count',
    materials: 'Select materials',
    timeline: 'Select timeline',
    budget: 'Select budget',
    name: 'Enter your name',
    email: 'Enter email',
    emailInvalid: 'Enter a valid email',
    description: 'Add a description',
    invalidUrl: 'Each link must be a valid URL',
    submitWizardFailed: 'Failed to submit request',
    submitUploadFailed: 'Failed to submit materials',
    fileTooLarge: 'File is too large',
    invalidFile: 'Invalid file',
    unsupportedFileType: 'Unsupported file type',
    maxFiles: `Maximum ${MAX_PROPOSAL_FILES} files allowed`,
  }
}

function hasAllowedExtension(filename: string) {
  const lower = filename.toLowerCase()
  return ALLOWED_PROPOSAL_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

function validateProposalFile(file: File, locale: Locale) {
  const t = getMessages(locale)

  if (!(typeof File !== 'undefined' && file instanceof File)) {
    return t.invalidFile
  }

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

function validateFiles(files: File[], locale: Locale) {
  const t = getMessages(locale)

  if (files.length > MAX_PROPOSAL_FILES) {
    return t.maxFiles
  }

  for (const file of files) {
    const error = validateProposalFile(file, locale)
    if (error) {
      return `${file.name}: ${error}`
    }
  }

  return null
}

function isValidEmail(value: string) {
  return /\S+@\S+\.\S+/.test(value)
}

function isValidUrl(value: string) {
  try {
    new URL(value)
    return true
  } catch {
    return false
  }
}

function validateWizardStep(step: number, data: WizardData, locale: Locale) {
  const t = getMessages(locale)

  switch (step) {
    case 1:
      if (!data.projectType?.trim()) return t.projectType
      return null

    case 2:
      if (!data.projectGoal?.trim()) return t.projectGoal
      return null

    case 3:
      if (!data.teamType?.trim()) return t.teamType
      return null

    case 4:
      if (!data.rolesCount?.trim()) return t.rolesCount
      if (!data.screenCount?.trim()) return t.screenCount
      return null

    case 5:
      if (!data.materials.length) return t.materials
      return null

    case 6:
      if (!data.timeline?.trim()) return t.timeline
      if (!data.budget?.trim()) return t.budget
      return null

    case 7:
      if (!data.name?.trim()) return t.name
      if (!data.email?.trim()) return t.email
      if (!isValidEmail(data.email)) return t.emailInvalid
      return null

    default:
      return null
  }
}

function ChoiceCard({
  active,
  title,
  description,
  rtl,
  onClick,
}: {
  active: boolean
  title: string
  description?: string | null
  rtl: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-sm border p-4 transition-all',
        active
          ? 'border-foreground bg-foreground/5'
          : 'border-border hover:border-foreground/30',
        rtl ? 'text-right' : 'text-left',
      )}
    >
      <div className="text-sm font-medium text-foreground">{title}</div>
      {description ? (
        <div className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {description}
        </div>
      ) : null}
    </button>
  )
}

function UploadChip({
  label,
  icon,
  rtl,
  onRemove,
}: {
  label: string
  icon: 'file' | 'link'
  rtl: boolean
  onRemove: () => void
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between rounded-sm bg-secondary/30 p-3',
        rtl && 'flex-row-reverse',
      )}
    >
      <div className={cn('flex items-center gap-3', rtl && 'flex-row-reverse')}>
        {icon === 'file' ? (
          <FileText className="h-4 w-4 text-muted-foreground" />
        ) : (
          <LinkIcon className="h-4 w-4 text-muted-foreground" />
        )}

        <span
          className="max-w-[420px] truncate text-sm text-foreground"
          dir={icon === 'link' ? 'ltr' : undefined}
        >
          {label}
        </span>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="text-muted-foreground transition-colors hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

function WizardStepHeader({
  currentStep,
  totalSteps,
  wizardCopy,
  rtl,
}: {
  currentStep: number
  totalSteps: number
  wizardCopy?: CopyItem[] | null
  rtl: boolean
}) {
  const counter = `${getCopyValue(wizardCopy, 'stepCounterPrefix', 'Step')} ${currentStep} ${getCopyValue(
    wizardCopy,
    'stepCounterConnector',
    'of',
  )} ${totalSteps}`

  return (
    <div className="border-b border-border px-8 py-6">
      <div
        className={cn(
          'mb-4 flex items-center justify-between',
          rtl && 'flex-row-reverse',
        )}
      >
        <div
          className={cn(
            'flex items-center gap-2 text-sm text-muted-foreground',
            rtl && 'flex-row-reverse',
          )}
        >
          {rtl ? (
            <ArrowRight className="h-4 w-4" />
          ) : (
            <ArrowLeft className="h-4 w-4" />
          )}
          {getCopyValue(
            wizardCopy,
            currentStep === 1 ? 'firstBackLabel' : 'backStepLabel',
            currentStep === 1 ? 'Back' : 'Previous step',
          )}
        </div>

        <span className="text-xs uppercase tracking-wider text-muted-foreground">
          {counter}
        </span>
      </div>

      <div className="flex gap-1.5">
        {Array.from({ length: totalSteps }).map((_, index) => {
          const step = index + 1

          return (
            <div
              key={step}
              className={cn(
                'h-1 flex-1 rounded-full transition-colors',
                step < currentStep
                  ? 'bg-signature-cobalt'
                  : step === currentStep
                    ? rtl
                      ? 'bg-gradient-to-l from-signature-cobalt to-signature-brass'
                      : 'bg-gradient-to-r from-signature-cobalt to-signature-brass'
                    : 'bg-border',
              )}
            />
          )
        })}
      </div>
    </div>
  )
}

function IntroView({
  block,
  locale,
  onStartWizard,
  onStartUpload,
}: {
  block: ProposalFlowProposalBlockData
  locale: Locale
  onStartWizard: () => void
  onStartUpload: () => void
}) {
  const rtl = isRTL(locale)
  const isArabic = locale === 'ar'

  return (
    <section className="py-12 lg:py-16">
      <div className="mx-auto max-w-4xl px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <div
            className={cn(
              'group relative rounded-sm border border-border bg-card p-8 transition-colors hover:border-accent/40',
              rtl && 'text-right',
            )}
          >
            <div className={cn('absolute top-6', rtl ? 'left-6' : 'right-6')}>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10">
                <FileText className="h-5 w-5 text-accent" />
              </div>
            </div>

            <div className={rtl ? 'pl-14' : 'pr-14'}>
              <h3 className="mb-3 font-serif text-xl font-medium text-foreground">
                {getCopyValue(block.introCopy, 'briefCardTitle')}
              </h3>
              <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
                {getCopyValue(block.introCopy, 'briefCardDescription')}
              </p>
            </div>

            <Button
              type="button"
              onClick={onStartWizard}
              className="h-10 bg-foreground px-6 text-[11px] uppercase tracking-[0.12em] text-background hover:bg-foreground/90"
            >
              {getCopyValue(block.introCopy, 'briefButtonLabel')}
              {rtl ? (
                <ArrowLeft className="mr-2 h-3.5 w-3.5" />
              ) : (
                <ArrowRight className="ml-2 h-3.5 w-3.5" />
              )}
            </Button>
          </div>

          <div
            className={cn(
              'group relative rounded-sm border border-border bg-card p-8 transition-colors hover:border-accent/40',
              rtl && 'text-right',
            )}
          >
            <div className={cn('absolute top-6', rtl ? 'left-6' : 'right-6')}>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
                <Upload className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>

            <div className={rtl ? 'pl-14' : 'pr-14'}>
              <h3 className="mb-3 font-serif text-xl font-medium text-foreground">
                {getCopyValue(block.introCopy, 'uploadCardTitle')}
              </h3>
              <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
                {getCopyValue(block.introCopy, 'uploadCardDescription')}
              </p>
            </div>

            <Button
              type="button"
              onClick={onStartUpload}
              variant="outline"
              className="h-10 border-foreground/20 px-6 text-[11px] uppercase tracking-[0.12em] text-foreground hover:bg-foreground/5"
              data-proposal-upload-trigger
            >
              {getCopyValue(block.introCopy, 'uploadButtonLabel')}
              {rtl ? (
                <ArrowLeft className="mr-2 h-3.5 w-3.5" />
              ) : (
                <ArrowRight className="ml-2 h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        </div>

        <div className="mt-16 lg:mt-20">
          <div className="mb-8 flex items-center gap-4">
            <span className="h-px flex-1 bg-border/60" />
            <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground/70">
              {getCopyValue(block.introCopy, 'processEyebrow')}
            </span>
            <span className="h-px flex-1 bg-border/60" />
          </div>

          <div className="mb-10 text-center">
            <h3 className="mb-4 font-serif text-2xl font-light text-foreground lg:text-[1.75rem]">
              {getCopyValue(block.introCopy, 'processTitle')}
            </h3>
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground lg:text-base">
              {getCopyValue(block.introCopy, 'processDescription')}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
            {block.introProcessSteps?.map((step, index) => {
              if (!step?.title || !step?.description) return null

              const iconKey =
                step.icon === 'arrowUpRight' && isArabic
                  ? 'arrowUpLeft'
                  : step.icon ?? 'target'

              const Icon = PROCESS_ICONS[iconKey] ?? Target

              return (
                <div
                  key={`${step.title}-${index}`}
                  className={cn(
                    'relative rounded-sm border border-border/50 bg-secondary/30 p-5',
                    rtl && 'text-right',
                  )}
                >
                  <div
                    className={cn(
                      'absolute top-4 text-[10px] font-medium text-muted-foreground/40',
                      rtl ? 'left-4' : 'right-4',
                    )}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </div>

                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background">
                    <Icon className="h-4 w-4 text-foreground/70" />
                  </div>

                  <h4 className="mb-2 text-sm font-medium text-foreground">
                    {step.title}
                  </h4>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

function WizardSidebar({
  block,
  locale,
  currentStep,
}: {
  block: ProposalFlowProposalBlockData
  locale: Locale
  currentStep: number
  data: WizardData
}) {
  const rtl = isRTL(locale)
  const isArabic = locale === 'ar'
  const steps = block.wizardStepLabels ?? []

  return (
    <div className="hidden lg:block space-y-6">
      <div
        className={cn(
          'rounded-sm p-6',
          isArabic
            ? 'sticky top-32 border border-border/50 bg-secondary/30'
            : 'border border-border/50 bg-secondary/30',
        )}
      >
        <h4 className="mb-4 text-xs uppercase tracking-wider text-muted-foreground">
          {getCopyValue(
            block.wizardCopy,
            'progressTitle',
            locale === 'ar' ? 'خطوات الـ Brief' : 'Brief Progress',
          )}
        </h4>

        <div className="space-y-3">
          {steps.map((step, index) => {
            const stepId = index + 1
            const completed = stepId < currentStep
            const active = stepId === currentStep

            return (
              <div
                key={`${step.value}-${stepId}`}
                className={cn(
                  'flex items-center gap-3 text-sm',
                  rtl && 'flex-row-reverse',
                  active
                    ? 'font-medium text-foreground'
                    : completed
                      ? 'text-muted-foreground'
                      : isArabic
                        ? 'text-muted-foreground/50'
                        : 'text-muted-foreground',
                )}
              >
                <div
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full text-xs',
                    completed
                      ? 'bg-signature-cobalt text-white'
                      : active
                        ? 'bg-foreground text-background'
                        : isArabic
                          ? 'bg-border text-muted-foreground'
                          : 'bg-secondary text-muted-foreground',
                  )}
                >
                  {completed ? <Check className="h-3 w-3" /> : stepId}
                </div>
                <span>{step.value}</span>
              </div>
            )
          })}
        </div>

        {getCopyValue(block.wizardCopy, 'supportNoteText') ? (
          <div className="mt-8 border-t border-border/50 pt-6">
            {getCopyValue(block.wizardCopy, 'supportNoteTitle') ? (
              <h4 className="mb-2 text-sm font-medium text-foreground">
                {getCopyValue(block.wizardCopy, 'supportNoteTitle')}
              </h4>
            ) : null}

            <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
              {getCopyValue(block.wizardCopy, 'supportNoteText')}
            </p>

            {getCopyValue(block.wizardCopy, 'supportEmail') ? (
              <a
                href={`mailto:${getCopyValue(block.wizardCopy, 'supportEmail')}`}
                className="text-xs text-accent hover:underline"
                dir="ltr"
              >
                {getCopyValue(block.wizardCopy, 'supportEmail')}
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}

function ProposalWizard({
  block,
  locale,
  onBack,
  onSuccess,
}: {
  block: ProposalFlowProposalBlockData
  locale: Locale
  onBack: () => void
  onSuccess: () => void
}) {
  const rtl = isRTL(locale)
  const isArabic = locale === 'ar'
  const t = getMessages(locale)

  const [currentStep, setCurrentStep] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [data, setData] = useState<WizardData>({
    complexityFlags: [],
    materials: [],
    uploadedFiles: [],
  })

  const totalSteps = block.wizardStepLabels?.length || 7

  const showNoCall = Boolean(getCopyValue(block.wizardCopy, 'noCallLabel'))
  const showExpert = Boolean(getCopyValue(block.wizardCopy, 'expertReviewLabel'))
  const showNda = Boolean(getCopyValue(block.wizardCopy, 'ndaLabel'))

  const clearError = () => setSubmitError(null)

  const toggleArrayValue = (key: 'complexityFlags' | 'materials', value: string) => {
    setData((prev) => {
      const current = prev[key] ?? []

      return {
        ...prev,
        [key]: current.includes(value)
          ? current.filter((item) => item !== value)
          : [...current, value],
      }
    })
  }

  const handleUploadFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const nextFiles = Array.from(e.target.files ?? [])
    if (!nextFiles.length) return

    const mergedFiles = [...data.uploadedFiles, ...nextFiles]
    const error = validateFiles(mergedFiles, locale)

    if (error) {
      setSubmitError(error)
      e.target.value = ''
      return
    }

    setSubmitError(null)
    setData((prev) => ({
      ...prev,
      uploadedFiles: mergedFiles,
    }))
    e.target.value = ''
  }

  const handlePrev = () => {
    setSubmitError(null)

    if (currentStep === 1) {
      onBack()
      return
    }

    setCurrentStep((prev) => prev - 1)
  }

  const handleNext = async () => {
    const stepError = validateWizardStep(currentStep, data, locale)

    if (stepError) {
      setSubmitError(stepError)
      return
    }

    const filesError = validateFiles(data.uploadedFiles, locale)
    if (filesError) {
      setSubmitError(filesError)
      return
    }

    setSubmitError(null)

    if (currentStep !== totalSteps) {
      setCurrentStep((prev) => prev + 1)
      return
    }

    try {
      setSubmitting(true)
      setSubmitError(null)

      const formData = new FormData()

      appendString(formData, 'mode', 'wizard')
      appendString(formData, 'locale', locale)

      appendString(formData, 'projectType', data.projectType ?? '')
      appendString(formData, 'projectGoal', data.projectGoal ?? '')
      appendString(formData, 'teamType', data.teamType ?? '')

      appendString(formData, 'companyName', data.teamField1 ?? '')
      appendString(formData, 'website', data.teamField2 ?? '')
      appendString(formData, 'teamSize', data.teamField3 ?? '')

      appendString(formData, 'rolesCount', data.rolesCount ?? '')
      appendString(formData, 'screenCount', data.screenCount ?? '')
      appendJsonArray(formData, 'complexityFlags', data.complexityFlags)

      appendJsonArray(formData, 'materials', data.materials)

      appendString(formData, 'timeline', data.timeline ?? '')
      appendString(formData, 'budget', data.budget ?? '')

      appendString(formData, 'name', data.name ?? '')
      appendString(formData, 'email', data.email ?? '')
      appendString(formData, 'company', data.company ?? '')
      appendString(formData, 'role', data.role ?? '')
      appendString(formData, 'region', data.region ?? '')
      appendString(formData, 'phone', data.phone ?? '')
      appendString(formData, 'comment', data.comment ?? '')
      appendString(formData, 'briefNotes', '')

      appendBoolean(formData, 'noCallFirst', data.noCallFirst)
      appendBoolean(formData, 'expertReview', data.expertReview)
      appendBoolean(formData, 'nda', data.nda)

      data.uploadedFiles.forEach((file) => {
        formData.append('files', file)
      })

      const response = await fetch('/api/proposal-request', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok || !result?.ok) {
        setSubmitError(result?.error || t.submitWizardFailed)
        return
      }

      onSuccess()
    } catch (error) {
      console.error(error)
      setSubmitError(t.submitWizardFailed)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="py-8 lg:py-12">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr,320px] lg:gap-12">
          <div className="rounded-sm border border-border bg-card">
            <WizardStepHeader
              currentStep={currentStep}
              totalSteps={totalSteps}
              wizardCopy={block.wizardCopy}
              rtl={rtl}
            />

            <div className="p-8">
              {currentStep === 1 ? (
                <div>
                  <h2 className="mb-2 font-serif text-2xl font-medium text-foreground">
                    {getCopyValue(block.wizardCopy, 'projectTypeTitle')}
                  </h2>
                  <p className="mb-8 text-sm text-muted-foreground">
                    {getCopyValue(block.wizardCopy, 'projectTypeDescription')}
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {block.projectTypes?.map((type) =>
                      type?.value && type?.label ? (
                        <ChoiceCard
                          key={type.value}
                          active={data.projectType === type.value}
                          title={type.label}
                          description={type.description}
                          rtl={rtl}
                          onClick={() => {
                            clearError()
                            setData((prev) => ({
                              ...prev,
                              projectType: type.value!,
                            }))
                          }}
                        />
                      ) : null,
                    )}
                  </div>
                </div>
              ) : null}

              {currentStep === 2 ? (
                <div>
                  <h2 className="mb-2 font-serif text-2xl font-medium text-foreground">
                    {getCopyValue(block.wizardCopy, 'goalTitle')}
                  </h2>
                  <p className="mb-8 text-sm text-muted-foreground">
                    {getCopyValue(block.wizardCopy, 'goalDescription')}
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {block.projectGoals?.map((goal) =>
                      goal?.value && goal?.label ? (
                        <ChoiceCard
                          key={goal.value}
                          active={data.projectGoal === goal.value}
                          title={goal.label}
                          rtl={rtl}
                          onClick={() => {
                            clearError()
                            setData((prev) => ({
                              ...prev,
                              projectGoal: goal.value!,
                            }))
                          }}
                        />
                      ) : null,
                    )}
                  </div>
                </div>
              ) : null}

              {currentStep === 3 ? (
                <div>
                  <h2 className="mb-2 font-serif text-2xl font-medium text-foreground">
                    {getCopyValue(block.wizardCopy, 'teamTitle')}
                  </h2>
                  <p className="mb-8 text-sm text-muted-foreground">
                    {getCopyValue(block.wizardCopy, 'teamDescription')}
                  </p>

                  <div className="mb-8 grid gap-3 sm:grid-cols-2">
                    {block.teamTypes?.map((team) =>
                      team?.value && team?.label ? (
                        <ChoiceCard
                          key={team.value}
                          active={data.teamType === team.value}
                          title={team.label}
                          rtl={rtl}
                          onClick={() => {
                            clearError()
                            setData((prev) => ({
                              ...prev,
                              teamType: team.value!,
                            }))
                          }}
                        />
                      ) : null,
                    )}
                  </div>

                  <div className="grid gap-4 border-t border-border pt-6 sm:grid-cols-3">
                    <div>
                      <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                        {getCopyValue(block.wizardCopy, 'teamField1Label') ||
                          getCopyValue(block.wizardCopy, 'companyNameLabel')}
                      </label>
                      <Input
                        value={data.teamField1 ?? ''}
                        onChange={(e) => {
                          clearError()
                          setData((prev) => ({ ...prev, teamField1: e.target.value }))
                        }}
                        placeholder={
                          getCopyValue(block.wizardCopy, 'teamField1Placeholder') ||
                          getCopyValue(block.wizardCopy, 'companyNamePlaceholder')
                        }
                        className={cn('h-10', rtl && 'text-right')}
                        dir={isArabic ? 'rtl' : 'ltr'}
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                        {getCopyValue(block.wizardCopy, 'teamField2Label') ||
                          getCopyValue(block.wizardCopy, 'websiteLabel')}
                      </label>
                      <Input
                        value={data.teamField2 ?? ''}
                        onChange={(e) => {
                          clearError()
                          setData((prev) => ({ ...prev, teamField2: e.target.value }))
                        }}
                        placeholder={
                          getCopyValue(block.wizardCopy, 'teamField2Placeholder') ||
                          getCopyValue(block.wizardCopy, 'websitePlaceholder')
                        }
                        className="h-10"
                        dir="ltr"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                        {getCopyValue(block.wizardCopy, 'teamField3Label') ||
                          getCopyValue(block.wizardCopy, 'teamSizeLabel')}
                      </label>
                      <Input
                        value={data.teamField3 ?? ''}
                        onChange={(e) => {
                          clearError()
                          setData((prev) => ({ ...prev, teamField3: e.target.value }))
                        }}
                        placeholder={
                          getCopyValue(block.wizardCopy, 'teamField3Placeholder') ||
                          getCopyValue(block.wizardCopy, 'teamSizePlaceholder')
                        }
                        className={cn('h-10', rtl && 'text-right')}
                        dir={isArabic ? 'rtl' : 'ltr'}
                      />
                    </div>
                  </div>
                </div>
              ) : null}

              {currentStep === 4 ? (
                <div>
                  <h2 className="mb-2 font-serif text-2xl font-medium text-foreground">
                    {getCopyValue(block.wizardCopy, 'complexityTitle')}
                  </h2>
                  <p className="mb-8 text-sm text-muted-foreground">
                    {getCopyValue(block.wizardCopy, 'complexityDescription')}
                  </p>

                  <div className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                          {getCopyValue(block.wizardCopy, 'rolesCountLabel')}
                        </label>
                        <Input
                          value={data.rolesCount ?? ''}
                          onChange={(e) => {
                            clearError()
                            setData((prev) => ({ ...prev, rolesCount: e.target.value }))
                          }}
                          placeholder={getCopyValue(block.wizardCopy, 'rolesCountPlaceholder')}
                          className={cn('h-10', rtl && 'text-right')}
                          dir={isArabic ? 'rtl' : 'ltr'}
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                          {getCopyValue(block.wizardCopy, 'screenCountLabel')}
                        </label>
                        <Input
                          value={data.screenCount ?? ''}
                          onChange={(e) => {
                            clearError()
                            setData((prev) => ({ ...prev, screenCount: e.target.value }))
                          }}
                          placeholder={getCopyValue(block.wizardCopy, 'screenCountPlaceholder')}
                          className={cn('h-10', rtl && 'text-right')}
                          dir={isArabic ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                      {block.complexityFlags?.map((flag) =>
                        flag?.value ? (
                          <label
                            key={flag.value}
                            className={cn(
                              'flex cursor-pointer items-center gap-3 rounded-sm border border-border p-3 transition-colors hover:border-foreground/30',
                              rtl && 'flex-row-reverse',
                            )}
                          >
                            <Checkbox
                              checked={data.complexityFlags.includes(flag.value)}
                              onCheckedChange={() => {
                                clearError()
                                toggleArrayValue('complexityFlags', flag.value!)
                              }}
                            />
                            <span className="text-sm text-foreground">{flag.value}</span>
                          </label>
                        ) : null,
                      )}
                    </div>
                  </div>
                </div>
              ) : null}

              {currentStep === 5 ? (
                <div>
                  <h2 className="mb-2 font-serif text-2xl font-medium text-foreground">
                    {getCopyValue(block.wizardCopy, 'materialsTitle')}
                  </h2>
                  <p className="mb-8 text-sm text-muted-foreground">
                    {getCopyValue(block.wizardCopy, 'materialsDescription')}
                  </p>

                  <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {block.materialsOptions?.map((material) =>
                      material?.value && material?.label ? (
                        <button
                          key={material.value}
                          type="button"
                          onClick={() => {
                            clearError()
                            toggleArrayValue('materials', material.value!)
                          }}
                          className={cn(
                            'rounded-sm border p-4 transition-all',
                            data.materials.includes(material.value)
                              ? 'border-foreground bg-foreground/5'
                              : 'border-border hover:border-foreground/30',
                            rtl ? 'text-right' : 'text-left',
                          )}
                        >
                          <div
                            className={cn(
                              'flex items-center gap-2',
                              rtl ? 'justify-end flex-row-reverse' : '',
                            )}
                          >
                            {data.materials.includes(material.value) ? (
                              <Check className="h-4 w-4 text-foreground" />
                            ) : null}
                            <span className="text-sm font-medium text-foreground">
                              {material.label}
                            </span>
                          </div>
                        </button>
                      ) : null,
                    )}
                  </div>

                  <label className="block cursor-pointer">
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleUploadFiles}
                    />

                    <div className="rounded-sm border-2 border-dashed border-border p-8 text-center transition-colors hover:border-foreground/30">
                      <Upload className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                      <p className="mb-1 text-sm text-foreground">
                        {getCopyValue(
                          block.wizardCopy,
                          'wizardUploadTitle',
                          getCopyValue(block.wizardCopy, 'wizardUploadLabel'),
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {getCopyValue(block.wizardCopy, 'wizardUploadHint')}
                      </p>
                    </div>
                  </label>

                  {data.uploadedFiles.length ? (
                    <div className="mt-4 space-y-2">
                      {data.uploadedFiles.map((file, index) => (
                        <UploadChip
                          key={`${file.name}-${index}`}
                          label={file.name}
                          icon="file"
                          rtl={rtl}
                          onRemove={() => {
                            clearError()
                            setData((prev) => ({
                              ...prev,
                              uploadedFiles: prev.uploadedFiles.filter((_, i) => i !== index),
                            }))
                          }}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {currentStep === 6 ? (
                <div>
                  <h2 className="mb-2 font-serif text-2xl font-medium text-foreground">
                    {getCopyValue(block.wizardCopy, 'timelineTitle')}
                  </h2>
                  <p className="mb-8 text-sm text-muted-foreground">
                    {getCopyValue(block.wizardCopy, 'timelineDescription')}
                  </p>

                  <div className="space-y-8">
                    <div>
                      <label className="mb-3 block text-xs uppercase tracking-wider text-muted-foreground">
                        {getCopyValue(block.wizardCopy, 'timelineLabel')}
                      </label>

                      <div className="flex flex-wrap gap-2">
                        {block.timelineOptions?.map((option) =>
                          option?.value && option?.label ? (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => {
                                clearError()
                                setData((prev) => ({ ...prev, timeline: option.value! }))
                              }}
                              className={cn(
                                'rounded-sm border px-4 py-2 text-sm transition-all',
                                data.timeline === option.value
                                  ? 'border-foreground bg-foreground text-background'
                                  : 'border-border text-foreground hover:border-foreground/30',
                              )}
                            >
                              {option.label}
                            </button>
                          ) : null,
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="mb-3 block text-xs uppercase tracking-wider text-muted-foreground">
                        {getCopyValue(block.wizardCopy, 'budgetLabel')}
                      </label>

                      <div className="flex flex-wrap gap-2">
                        {block.budgetOptions?.map((option) =>
                          option?.value && option?.label ? (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => {
                                clearError()
                                setData((prev) => ({ ...prev, budget: option.value! }))
                              }}
                              className={cn(
                                'rounded-sm border px-4 py-2 text-sm transition-all',
                                data.budget === option.value
                                  ? 'border-foreground bg-foreground text-background'
                                  : 'border-border text-foreground hover:border-foreground/30',
                              )}
                            >
                              {option.label}
                            </button>
                          ) : null,
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {currentStep === 7 ? (
                <div>
                  <h2 className="mb-2 font-serif text-2xl font-medium text-foreground">
                    {getCopyValue(block.wizardCopy, 'contactTitle')}
                  </h2>
                  <p className="mb-8 text-sm text-muted-foreground">
                    {getCopyValue(block.wizardCopy, 'contactDescription')}
                  </p>

                  <div className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                          {getCopyValue(block.wizardCopy, 'nameLabel')}
                        </label>
                        <Input
                          value={data.name ?? ''}
                          onChange={(e) => {
                            clearError()
                            setData((prev) => ({ ...prev, name: e.target.value }))
                          }}
                          placeholder={getCopyValue(block.wizardCopy, 'namePlaceholder')}
                          className={cn('h-10', rtl && 'text-right')}
                          dir={isArabic ? 'rtl' : 'ltr'}
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                          {getCopyValue(block.wizardCopy, 'emailLabel')}
                        </label>
                        <Input
                          type="email"
                          value={data.email ?? ''}
                          onChange={(e) => {
                            clearError()
                            setData((prev) => ({ ...prev, email: e.target.value }))
                          }}
                          placeholder={getCopyValue(block.wizardCopy, 'emailPlaceholder')}
                          className="h-10"
                          dir="ltr"
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      {getCopyValue(block.wizardCopy, 'companyLabel') ? (
                        <div>
                          <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                            {getCopyValue(block.wizardCopy, 'companyLabel')}
                          </label>
                          <Input
                            value={data.company ?? ''}
                            onChange={(e) => {
                              clearError()
                              setData((prev) => ({ ...prev, company: e.target.value }))
                            }}
                            placeholder={getCopyValue(block.wizardCopy, 'companyPlaceholder')}
                            className={cn('h-10', rtl && 'text-right')}
                            dir={isArabic ? 'rtl' : 'ltr'}
                          />
                        </div>
                      ) : null}

                      {getCopyValue(block.wizardCopy, 'roleLabel') ? (
                        <div>
                          <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                            {getCopyValue(block.wizardCopy, 'roleLabel')}
                          </label>
                          <Input
                            value={data.role ?? ''}
                            onChange={(e) => {
                              clearError()
                              setData((prev) => ({ ...prev, role: e.target.value }))
                            }}
                            placeholder={getCopyValue(block.wizardCopy, 'rolePlaceholder')}
                            className={cn('h-10', rtl && 'text-right')}
                            dir={isArabic ? 'rtl' : 'ltr'}
                          />
                        </div>
                      ) : null}

                      {getCopyValue(block.wizardCopy, 'regionLabel') ? (
                        <div>
                          <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                            {getCopyValue(block.wizardCopy, 'regionLabel')}
                          </label>
                          <Input
                            value={data.region ?? ''}
                            onChange={(e) => {
                              clearError()
                              setData((prev) => ({ ...prev, region: e.target.value }))
                            }}
                            placeholder={getCopyValue(block.wizardCopy, 'regionPlaceholder')}
                            className={cn('h-10', rtl && 'text-right')}
                            dir={isArabic ? 'rtl' : 'ltr'}
                          />
                        </div>
                      ) : null}

                      {!getCopyValue(block.wizardCopy, 'regionLabel') &&
                      getCopyValue(block.wizardCopy, 'phoneLabelInline') ? (
                        <div>
                          <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                            {getCopyValue(block.wizardCopy, 'phoneLabelInline')}
                          </label>
                          <Input
                            value={data.phone ?? ''}
                            onChange={(e) => {
                              clearError()
                              setData((prev) => ({ ...prev, phone: e.target.value }))
                            }}
                            placeholder={getCopyValue(block.wizardCopy, 'phonePlaceholder')}
                            className="h-10"
                            dir="ltr"
                          />
                        </div>
                      ) : null}
                    </div>

                    {getCopyValue(block.wizardCopy, 'phoneLabel') ? (
                      <div>
                        <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                          {getCopyValue(block.wizardCopy, 'phoneLabel')}
                        </label>
                        <Input
                          value={data.phone ?? ''}
                          onChange={(e) => {
                            clearError()
                            setData((prev) => ({ ...prev, phone: e.target.value }))
                          }}
                          placeholder={getCopyValue(block.wizardCopy, 'phonePlaceholder')}
                          className="h-10"
                          dir="ltr"
                        />
                      </div>
                    ) : null}

                    {getCopyValue(block.wizardCopy, 'commentLabel') ? (
                      <div>
                        <label className="mb-2 block text-xs uppercase tracking-wider text-muted-foreground">
                          {getCopyValue(block.wizardCopy, 'commentLabel')}
                        </label>
                        <Textarea
                          value={data.comment ?? ''}
                          onChange={(e) => {
                            clearError()
                            setData((prev) => ({ ...prev, comment: e.target.value }))
                          }}
                          placeholder={getCopyValue(block.wizardCopy, 'commentPlaceholder')}
                          rows={4}
                          className={rtl ? 'text-right' : undefined}
                          dir={isArabic ? 'rtl' : 'ltr'}
                        />
                      </div>
                    ) : null}

                    {showNoCall || showExpert || showNda ? (
                      <div className="space-y-3 border-t border-border pt-4">
                        {showNoCall ? (
                          <label
                            className={cn(
                              'flex cursor-pointer items-start gap-3',
                              rtl && 'flex-row-reverse',
                            )}
                          >
                            <Checkbox
                              checked={Boolean(data.noCallFirst)}
                              onCheckedChange={(checked) => {
                                clearError()
                                setData((prev) => ({
                                  ...prev,
                                  noCallFirst: Boolean(checked),
                                }))
                              }}
                              className="mt-0.5"
                            />
                            <span className="text-sm text-foreground">
                              {getCopyValue(block.wizardCopy, 'noCallLabel')}
                            </span>
                          </label>
                        ) : null}

                        {showExpert ? (
                          <label
                            className={cn(
                              'flex cursor-pointer items-start gap-3',
                              rtl && 'flex-row-reverse',
                            )}
                          >
                            <Checkbox
                              checked={Boolean(data.expertReview)}
                              onCheckedChange={(checked) => {
                                clearError()
                                setData((prev) => ({
                                  ...prev,
                                  expertReview: Boolean(checked),
                                }))
                              }}
                              className="mt-0.5"
                            />
                            <span className="text-sm text-foreground">
                              {getCopyValue(block.wizardCopy, 'expertReviewLabel')}
                            </span>
                          </label>
                        ) : null}

                        {showNda ? (
                          <label
                            className={cn(
                              'flex cursor-pointer items-start gap-3 rounded-sm border border-border p-4 transition-colors hover:border-foreground/30',
                              rtl && 'flex-row-reverse',
                            )}
                          >
                            <Checkbox
                              checked={Boolean(data.nda)}
                              onCheckedChange={(checked) => {
                                clearError()
                                setData((prev) => ({
                                  ...prev,
                                  nda: Boolean(checked),
                                }))
                              }}
                              className="mt-0.5"
                            />

                            <div>
                              <span className="text-sm text-foreground">
                                {getCopyValue(block.wizardCopy, 'ndaLabel')}
                              </span>
                              {getCopyValue(block.wizardCopy, 'ndaDescription') ? (
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {getCopyValue(block.wizardCopy, 'ndaDescription')}
                                </p>
                              ) : null}
                            </div>
                          </label>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {submitError ? (
                <div className="mt-6 rounded-sm border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  {submitError}
                </div>
              ) : null}

              <div
                className={cn(
                  'mt-10 flex items-center justify-between border-t border-border pt-6',
                  rtl && 'flex-row-reverse',
                )}
              >
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={submitting}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                >
                  {getCopyValue(
                    block.wizardCopy,
                    currentStep === 1 ? 'cancelLabel' : 'backLabel',
                    currentStep === 1 ? 'Cancel' : 'Back',
                  )}
                </button>

                <Button
                  type="button"
                  onClick={handleNext}
                  disabled={submitting}
                  className="h-10 bg-foreground px-6 text-[11px] uppercase tracking-[0.12em] text-background hover:bg-foreground/90 disabled:opacity-50"
                >
                  {submitting
                    ? '...'
                    : getCopyValue(
                        block.wizardCopy,
                        currentStep === totalSteps ? 'submitLabel' : 'nextLabel',
                        currentStep === totalSteps ? 'Submit' : 'Continue',
                      )}
                  {rtl ? (
                    <ArrowLeft className="mr-2 h-3.5 w-3.5" />
                  ) : (
                    <ArrowRight className="ml-2 h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          <WizardSidebar
            block={block}
            locale={locale}
            currentStep={currentStep}
            data={data}
          />
        </div>
      </div>
    </section>
  )
}

function UploadMaterialsView({
  block,
  locale,
  onBack,
  onSuccess,
}: {
  block: ProposalFlowProposalBlockData
  locale: Locale
  onBack: () => void
  onSuccess: () => void
}) {
  const rtl = isRTL(locale)
  const isArabic = locale === 'ar'
  const t = getMessages(locale)

  const [files, setFiles] = useState<File[]>([])
  const [links, setLinks] = useState<string[]>([])
  const [newLink, setNewLink] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const clearError = () => setSubmitError(null)

  const addLink = () => {
    const candidate = newLink.trim()
    if (!candidate) return
    clearError()
    setLinks((prev) => [...prev, candidate])
    setNewLink('')
  }

  const removeLink = (index: number) => {
    clearError()
    setLinks((prev) => prev.filter((_, i) => i !== index))
  }

  const handleUploadFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const nextFiles = Array.from(e.target.files ?? [])
    if (!nextFiles.length) return

    const mergedFiles = [...files, ...nextFiles]
    const error = validateFiles(mergedFiles, locale)

    if (error) {
      setSubmitError(error)
      e.target.value = ''
      return
    }

    setSubmitError(null)
    setFiles(mergedFiles)
    e.target.value = ''
  }

  const handleSubmit = async () => {
    if (!name.trim()) {
      setSubmitError(t.name)
      return
    }

    if (!email.trim()) {
      setSubmitError(t.email)
      return
    }

    if (!isValidEmail(email.trim())) {
      setSubmitError(t.emailInvalid)
      return
    }

    if (!description.trim()) {
      setSubmitError(t.description)
      return
    }

    const invalidLink = links.find((link) => !isValidUrl(link))
    if (invalidLink) {
      setSubmitError(t.invalidUrl)
      return
    }

    const filesError = validateFiles(files, locale)
    if (filesError) {
      setSubmitError(filesError)
      return
    }

    try {
      setSubmitting(true)
      setSubmitError(null)

      const formData = new FormData()

      appendString(formData, 'mode', 'upload')
      appendString(formData, 'locale', locale)
      appendString(formData, 'name', name.trim())
      appendString(formData, 'email', email.trim())
      appendString(formData, 'description', description.trim())
      appendJsonArray(formData, 'links', links)

      files.forEach((file) => {
        formData.append('files', file)
      })

      const response = await fetch('/api/proposal-request', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok || !result?.ok) {
        setSubmitError(result?.error || t.submitUploadFailed)
        return
      }

      onSuccess()
    } catch (error) {
      console.error(error)
      setSubmitError(t.submitUploadFailed)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="py-8 lg:py-12">
      <div className="mx-auto max-w-3xl px-6 lg:px-8">
        <div className="rounded-sm border border-border bg-card">
          <div className="border-b border-border px-8 py-6">
            <button
              type="button"
              onClick={onBack}
              className={cn(
                'mb-4 flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground',
                rtl && 'flex-row-reverse',
              )}
            >
              {rtl ? (
                <ArrowRight className="h-4 w-4" />
              ) : (
                <ArrowLeft className="h-4 w-4" />
              )}
              {getCopyValue(block.uploadCopy, 'backLabel', 'Back')}
            </button>

            <h2 className="mb-2 font-serif text-2xl font-medium text-foreground">
              {getCopyValue(block.uploadCopy, 'title')}
            </h2>
            <p className="text-sm text-muted-foreground">
              {getCopyValue(block.uploadCopy, 'description')}
            </p>
          </div>

          <div className="space-y-8 p-8">
            <div>
              <label className="mb-3 block text-xs uppercase tracking-wider text-muted-foreground">
                {getCopyValue(block.uploadCopy, 'filesLabel')}
              </label>

              <label className="block cursor-pointer">
                <input type="file" multiple className="hidden" onChange={handleUploadFiles} />
                <div className="rounded-sm border-2 border-dashed border-border p-10 text-center transition-colors hover:border-foreground/30">
                  <Upload className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
                  <p className="mb-2 text-foreground">
                    {getCopyValue(block.uploadCopy, 'filesTitle')}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {getCopyValue(block.uploadCopy, 'filesHint')}
                  </p>
                </div>
              </label>

              {files.length ? (
                <div className="mt-4 space-y-2">
                  {files.map((file, index) => (
                    <UploadChip
                      key={`${file.name}-${index}`}
                      label={file.name}
                      icon="file"
                      rtl={rtl}
                      onRemove={() => {
                        clearError()
                        setFiles((prev) => prev.filter((_, i) => i !== index))
                      }}
                    />
                  ))}
                </div>
              ) : null}
            </div>

            <div>
              <label className="mb-3 block text-xs uppercase tracking-wider text-muted-foreground">
                {getCopyValue(block.uploadCopy, 'linksLabel')}
              </label>

              <div className={cn('flex gap-3', rtl && 'flex-row-reverse')}>
                <Input
                  value={newLink}
                  onChange={(e) => {
                    clearError()
                    setNewLink(e.target.value)
                  }}
                  placeholder={getCopyValue(block.uploadCopy, 'linksPlaceholder')}
                  className="h-10 flex-1"
                  dir="ltr"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addLink()
                    }
                  }}
                />
                <Button type="button" onClick={addLink} variant="outline" className="h-10 px-4">
                  <LinkIcon className="h-4 w-4" />
                </Button>
              </div>

              {links.length ? (
                <div className="mt-4 space-y-2">
                  {links.map((link, index) => (
                    <UploadChip
                      key={`${link}-${index}`}
                      label={link}
                      icon="link"
                      rtl={rtl}
                      onRemove={() => removeLink(index)}
                    />
                  ))}
                </div>
              ) : null}
            </div>

            <div>
              <label className="mb-3 block text-xs uppercase tracking-wider text-muted-foreground">
                {getCopyValue(block.uploadCopy, 'descriptionLabel')}
              </label>
              <Textarea
                value={description}
                onChange={(e) => {
                  clearError()
                  setDescription(e.target.value)
                }}
                placeholder={getCopyValue(block.uploadCopy, 'descriptionPlaceholder')}
                rows={5}
                dir={isArabic ? 'rtl' : 'ltr'}
                className={rtl ? 'text-right' : undefined}
              />
            </div>

            <div className="border-t border-border pt-6">
              <label className="mb-3 block text-xs uppercase tracking-wider text-muted-foreground">
                {getCopyValue(block.uploadCopy, 'contactLabel')}
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  value={name}
                  onChange={(e) => {
                    clearError()
                    setName(e.target.value)
                  }}
                  placeholder={getCopyValue(block.uploadCopy, 'namePlaceholder')}
                  className={cn('h-10', rtl && 'text-right')}
                  dir={isArabic ? 'rtl' : 'ltr'}
                />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    clearError()
                    setEmail(e.target.value)
                  }}
                  placeholder={getCopyValue(block.uploadCopy, 'emailPlaceholder')}
                  className="h-10"
                  dir="ltr"
                />
              </div>
            </div>

            {submitError ? (
              <div className="rounded-sm border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {submitError}
              </div>
            ) : null}

            <div
              className={cn(
                'flex items-center justify-between border-t border-border pt-6',
                rtl && 'flex-row-reverse',
              )}
            >
              <button
                type="button"
                onClick={onBack}
                disabled={submitting}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
              >
                {getCopyValue(block.uploadCopy, 'cancelLabel', 'Cancel')}
              </button>

              <Button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="h-10 bg-foreground px-6 text-[11px] uppercase tracking-[0.12em] text-background hover:bg-foreground/90 disabled:opacity-50"
              >
                {submitting
                  ? '...'
                  : getCopyValue(block.uploadCopy, 'submitLabel', 'Submit')}
                {rtl ? (
                  <ArrowLeft className="mr-2 h-3.5 w-3.5" />
                ) : (
                  <ArrowRight className="ml-2 h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function SuccessView({
  block,
  locale,
  onUploadMore,
}: {
  block: ProposalFlowProposalBlockData
  locale: Locale
  onUploadMore: () => void
}) {
  const rtl = isRTL(locale)

  return (
    <section className="pb-20 pt-32 lg:pb-28 lg:pt-40">
      <div className="mx-auto max-w-3xl px-6 lg:px-8">
        <div className="mb-8 flex justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-accent/15">
            <Check className="h-10 w-10 text-accent" />
          </div>
        </div>

        <div className="mb-12 text-center">
          <h1 className="mb-4 font-serif text-3xl font-light text-foreground sm:text-4xl lg:text-5xl">
            {getCopyValue(block.successCopy, 'title')}
          </h1>
          <p className="mx-auto max-w-xl text-lg text-muted-foreground">
            {getCopyValue(block.successCopy, 'description')}
          </p>
        </div>

        <div className="mb-12 rounded-sm border border-border bg-card p-8">
          <h3 className="mb-6 text-center text-xs uppercase tracking-wider text-muted-foreground">
            {getCopyValue(block.successCopy, 'stepsTitle')}
          </h3>

          <div className="grid gap-6 sm:grid-cols-2">
            {block.successSteps?.map((step) =>
              step?.number && step?.title && step?.description ? (
                <div
                  key={step.number}
                  className={cn('flex gap-4', rtl && 'flex-row-reverse text-right')}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary">
                    <span className="text-xs font-medium text-foreground">
                      {step.number}
                    </span>
                  </div>
                  <div>
                    <div className="mb-1 text-sm font-medium text-foreground">
                      {step.title}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {step.description}
                    </div>
                  </div>
                </div>
              ) : null,
            )}
          </div>
        </div>

        <div
          className={cn(
            'flex flex-col items-center justify-center gap-4 sm:flex-row',
            rtl && 'sm:flex-row-reverse',
          )}
        >
          <Button
            asChild
            className="h-11 bg-foreground px-6 text-[11px] uppercase tracking-[0.12em] text-background hover:bg-foreground/90"
          >
            <Link href={getHrefForPageKey(block.successHomePageKey ?? 'home', locale)}>
              {rtl ? (
                <Home className="ml-2 h-4 w-4" />
              ) : (
                <Home className="mr-2 h-4 w-4" />
              )}
              {getCopyValue(block.successCopy, 'homeLabel')}
            </Link>
          </Button>

          <Button
            asChild
            variant="outline"
            className="h-11 border-foreground/20 px-6 text-[11px] uppercase tracking-[0.12em] text-foreground hover:bg-foreground/5"
          >
            <Link
              href={getHrefForPageKey(
                block.successPricingPageKey ?? 'pricing',
                locale,
              )}
            >
              {rtl ? (
                <Layers className="ml-2 h-4 w-4" />
              ) : (
                <Layers className="mr-2 h-4 w-4" />
              )}
              {getCopyValue(block.successCopy, 'pricingLabel')}
            </Link>
          </Button>

          <Button
            type="button"
            variant="ghost"
            className="h-11 px-6 text-[11px] uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
            onClick={onUploadMore}
          >
            {rtl ? (
              <Upload className="ml-2 h-4 w-4" />
            ) : (
              <Upload className="mr-2 h-4 w-4" />
            )}
            {getCopyValue(block.successCopy, 'uploadMoreLabel')}
          </Button>
        </div>

        {block.supportPoints?.length ? (
          <div className="mt-12 border-t border-border/50 pt-8">
            <div className="flex flex-wrap justify-center gap-x-8 gap-y-3">
              {block.supportPoints.map((point, index) =>
                point?.label ? (
                  <span key={`${point.label}-${index}`} className="text-sm text-muted-foreground">
                    {point.label}
                  </span>
                ) : null,
              )}
            </div>
          </div>
        ) : null}

        <div className="mt-12 text-center">
          <p className="text-sm text-muted-foreground">
            {getCopyValue(block.successCopy, 'supportNotePrefix')}{' '}
            <a
              href={`mailto:${getCopyValue(block.successCopy, 'supportEmail')}`}
              className="text-foreground hover:underline"
              dir="ltr"
            >
              {getCopyValue(block.successCopy, 'supportEmail')}
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}

export function ProposalFlowProposalBlockComponent({ block, locale }: Props) {
  const rtl = isRTL(locale)
  const [activeView, setActiveView] = useState<ViewState>('intro')

  return (
    <section dir={rtl ? 'rtl' : 'ltr'}>
      {activeView === 'success' ? (
        <SuccessView
          block={block}
          locale={locale}
          onUploadMore={() => setActiveView('upload')}
        />
      ) : (
        <>
          {activeView === 'intro' ? (
            <IntroView
              block={block}
              locale={locale}
              onStartWizard={() => setActiveView('wizard')}
              onStartUpload={() => setActiveView('upload')}
            />
          ) : null}

          {activeView === 'wizard' ? (
            <ProposalWizard
              block={block}
              locale={locale}
              onBack={() => setActiveView('intro')}
              onSuccess={() => setActiveView('success')}
            />
          ) : null}

          {activeView === 'upload' ? (
            <UploadMaterialsView
              block={block}
              locale={locale}
              onBack={() => setActiveView('intro')}
              onSuccess={() => setActiveView('success')}
            />
          ) : null}
        </>
      )}
    </section>
  )
}