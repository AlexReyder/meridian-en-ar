import type { Field, GlobalConfig } from 'payload'

import { PAGE_KEY_OPTIONS } from '@/lib/routes'

const linkFields = [
  {
    name: 'label',
    label: 'Название ссылки',
    type: 'text',
    required: true,
  },
  {
    name: 'pageKey',
    label: 'Страница',
    type: 'select',
    required: false,
    options: PAGE_KEY_OPTIONS,
  },
  {
    name: 'href',
    label: 'Внешняя ссылка',
    type: 'text',
    required: false,
  },
  {
    name: 'anchor',
    label: 'Якорь',
    type: 'text',
    required: false,
  },
]

export const Footer: GlobalConfig = {
  slug: 'footer',
  label: 'Подвал сайта',
  access: {
    read: () => true,
  },
  admin: {
    group: 'Глобальные настройки',
  },
  fields: [
    {
      name: 'brandName',
      label: 'Название бренда',
      type: 'text',
      localized: true,
      required: true,
    },
    {
      name: 'brandTagline',
      label: 'Подпись бренда',
      type: 'text',
      localized: true,
      required: true,
    },
    {
      name: 'description',
      label: 'Описание',
      type: 'textarea',
      localized: true,
      required: true,
    },

    {
      name: 'navigationTitle',
      label: 'Заголовок навигации',
      type: 'text',
      localized: true,
      required: true,
      defaultValue: 'Navigation',
    },
    {
      name: 'navigationLinks',
      label: 'Ссылки навигации',
      type: 'array',
      localized: true,
      required: true,
      minRows: 1,
      labels: {
        singular: 'Ссылка навигации',
        plural: 'Ссылки навигации',
      },
      fields: linkFields as Field[],
    },

    {
      name: 'ctaTitle',
      label: 'Заголовок CTA-блока',
      type: 'text',
      localized: true,
      required: true,
    },
    {
      name: 'ctaBody',
      label: 'Текст CTA-блока',
      type: 'textarea',
      localized: true,
      required: true,
    },
    {
      name: 'ctaButtonLabel',
      label: 'Текст CTA-кнопки',
      type: 'text',
      localized: true,
      required: true,
    },
    {
      name: 'ctaButtonPageKey',
      label: 'Страница CTA-кнопки',
      type: 'select',
      required: false,
      options: PAGE_KEY_OPTIONS,
    },
    {
      name: 'ctaButtonHref',
      label: 'Внешняя ссылка CTA-кнопки',
      type: 'text',
      required: false,
    },

    {
      name: 'bottomTextTemplate',
      label: 'Нижний текстовый шаблон',
      type: 'text',
      localized: true,
      required: true,
    },

    // Переходные legacy-поля — можно скрыть, чтобы не мешали, но не ломать старые данные
    {
      name: 'columns',
      label: 'Legacy columns',
      type: 'array',
      localized: true,
      required: false,
      admin: {
        hidden: true,
      },
      fields: [
        {
          name: 'type',
          type: 'select',
          required: false,
          options: [
            { label: 'Ссылки', value: 'links' },
            { label: 'CTA-блок', value: 'cta' },
          ],
        },
        {
          name: 'title',
          type: 'text',
          required: false,
        },
        {
          name: 'links',
          type: 'array',
          required: false,
          fields: linkFields as Field[],
        },
        {
          name: 'body',
          type: 'textarea',
          required: false,
        },
        {
          name: 'buttonLabel',
          type: 'text',
          required: false,
        },
        {
          name: 'buttonPageKey',
          type: 'select',
          required: false,
          options: PAGE_KEY_OPTIONS,
        },
        {
          name: 'buttonHref',
          type: 'text',
          required: false,
        },
      ],
    },
  ],
}