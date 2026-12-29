import { z } from 'zod'
import {
  MESSAGE_STATUSES,
  PROJECT_STATUSES,
  REQUEST_TYPES,
  SOCIAL_ICONS,
  TECH_GROUP_ICONS,
} from './constants.ts'

const valuesOf = <T extends readonly { value: string }[]>(options: T) =>
  options.map((option) => option.value) as [T[number]['value'], ...T[number]['value'][]]

const trimmed = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label} est requis.` })
    .trim()
    .min(min, min <= 1 ? `${label} est requis.` : `${label} doit contenir au moins ${min} caractères.`)
    .max(max, `${label} ne doit pas dépasser ${max} caractères.`)

const optionalText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} ne doit pas dépasser ${max} caractères.`).default('')

const emailSchema = (label: string, required: boolean) =>
  z
    .string()
    .trim()
    .max(200, `${label} est trop long.`)
    .pipe(required ? z.email(`Adresse e-mail invalide.`) : z.union([z.literal(''), z.email(`Adresse e-mail invalide.`)]))

/** N'accepte que des liens http(s), mailto ou des chemins internes sûrs. */
export const linkSchema = (max = 500) =>
  z
    .string()
    .trim()
    .max(max, 'Le lien est trop long.')
    .refine((value) => {
      if (value === '') return true
      if (value.startsWith('/') && !value.startsWith('//')) return !/[\s"'<>]/.test(value)
      return /^(https?:\/\/|mailto:)[^\s"'<>]+$/i.test(value) && URL.canParse(value)
    }, 'Lien invalide (utilisez https://…, mailto:… ou un chemin interne).')

export const imageRefSchema = z
  .string()
  .trim()
  .max(500, "Le chemin de l'image est trop long.")
  .refine(
    (value) =>
      value === '' ||
      /^\/uploads\/[A-Za-z0-9._-]+$/.test(value) ||
      /^\/images\/[A-Za-z0-9/._-]+$/.test(value) ||
      /^https:\/\/[^\s"'<>]+$/i.test(value),
    "Référence d'image invalide.",
  )

/* ------------------------------------------------------------------ */
/* Contact                                                             */
/* ------------------------------------------------------------------ */

export const contactSchema = z.object({
  fullName: trimmed(2, 100, 'Le nom complet').regex(/[A-Za-zÀ-ÖØ-öø-ÿ]{2}/, 'Indiquez un nom valide.'),
  email: emailSchema("L'adresse e-mail", true),
  subject: trimmed(3, 150, 'Le sujet'),
  requestType: z.enum(valuesOf(REQUEST_TYPES), { error: 'Choisissez un type de demande.' }),
  message: trimmed(20, 5000, 'Le message'),
  budget: optionalText(120, 'Le budget'),
  deadline: optionalText(120, 'Le délai'),
  website: z.string().max(500).optional().default(''),
  token: z.string().trim().min(10, 'Jeton de formulaire manquant.').max(200),
})
export type ContactInput = z.infer<typeof contactSchema>

/* ------------------------------------------------------------------ */
/* Projets                                                             */
/* ------------------------------------------------------------------ */

export const projectInputSchema = z.object({
  title: trimmed(2, 120, 'Le titre'),
  slug: z
    .string()
    .trim()
    .max(120, 'Le slug est trop long.')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug invalide (minuscules, chiffres et tirets uniquement).')
    .or(z.literal(''))
    .default(''),
  category: trimmed(2, 60, 'La catégorie'),
  shortDescription: trimmed(10, 300, 'La description courte'),
  description: optionalText(6000, 'La description complète'),
  context: optionalText(4000, 'Le contexte'),
  features: z
    .array(z.string().trim().min(1).max(200, 'Une fonctionnalité est trop longue.'))
    .max(30, '30 fonctionnalités maximum.')
    .default([]),
  technologies: z
    .array(z.string().trim().min(1).max(40, 'Une technologie est trop longue.'))
    .max(30, '30 technologies maximum.')
    .default([]),
  coverImage: imageRefSchema.default(''),
  gallery: z.array(imageRefSchema.min(1)).max(12, '12 images maximum dans la galerie.').default([]),
  demoUrl: linkSchema().default(''),
  githubUrl: linkSchema().default(''),
  status: z.enum(valuesOf(PROJECT_STATUSES), { error: 'Statut de projet invalide.' }).default('en-developpement'),
  projectDate: z
    .string()
    .trim()
    .regex(/^(\d{4}-(0[1-9]|1[0-2])|)$/, 'Date invalide (format AAAA-MM).')
    .default(''),
  featured: z.boolean().default(false),
  sortOrder: z.coerce.number().int('Ordre invalide.').min(0).max(9999).default(0),
})
export type ProjectInput = z.infer<typeof projectInputSchema>
export type Project = ProjectInput & { id: number; createdAt: string; updatedAt: string }

/** Valeurs initiales d'un formulaire de projet vierge (non validées : les champs requis restent vides). */
export function emptyProjectInput(): ProjectInput {
  return {
    title: '',
    slug: '',
    category: '',
    shortDescription: '',
    description: '',
    context: '',
    features: [],
    technologies: [],
    coverImage: '',
    gallery: [],
    demoUrl: '',
    githubUrl: '',
    status: PROJECT_STATUSES[0].value,
    projectDate: '',
    featured: false,
    sortOrder: 0,
  }
}

/* ------------------------------------------------------------------ */
/* Contenu administrable                                               */
/* ------------------------------------------------------------------ */

const itemId = z.string().trim().min(1).max(80)

export const pillarSchema = z.object({
  id: itemId,
  title: trimmed(2, 100, 'Le titre du pilier'),
  text: trimmed(2, 500, 'Le texte du pilier'),
})

export const profileSchema = z.object({
  fullName: trimmed(2, 120, 'Le nom complet'),
  alias: trimmed(2, 60, "L'alias"),
  role: trimmed(2, 100, "L'identité professionnelle"),
  heroTitle: trimmed(10, 160, "Le grand titre de l'accueil"),
  tagline: trimmed(10, 400, "La phrase d'accroche"),
  heroNote: optionalText(120, "La note de disponibilité"),
  heroPrimaryLabel: trimmed(2, 40, "Le libellé du bouton principal"),
  heroSecondaryLabel: trimmed(2, 40, "Le libellé du bouton secondaire"),
  heroPortrait: imageRefSchema.default(''),
  heroPortraitAlt: optionalText(160, "Le texte alternatif du portrait"),
  aboutKicker: optionalText(40, 'Le surtitre À propos'),
  aboutTitle: trimmed(3, 120, 'Le titre À propos'),
  aboutLead: trimmed(10, 500, "Le chapeau À propos"),
  aboutParagraphs: z
    .array(z.string().trim().min(1).max(1500, 'Un paragraphe est trop long.'))
    .max(8, '8 paragraphes maximum pour la présentation.')
    .default([]),
  aboutPillars: z.array(pillarSchema).max(6, '6 piliers maximum.').default([]),
  aboutFocus: z.array(z.string().trim().min(1).max(120)).max(8, '8 éléments maximum.').default([]),
  projectsKicker: optionalText(40, 'Le surtitre Projets'),
  projectsTitle: trimmed(3, 120, 'Le titre Projets'),
  projectsSubtitle: optionalText(400, 'Le sous-titre Projets'),
  techKicker: optionalText(40, 'Le surtitre Technologies'),
  techTitle: trimmed(3, 120, 'Le titre Technologies'),
  techSubtitle: optionalText(400, 'Le sous-titre Technologies'),
  timelineKicker: optionalText(40, 'Le surtitre Parcours'),
  timelineTitle: trimmed(3, 120, 'Le titre Parcours'),
  timelineSubtitle: optionalText(400, 'Le sous-titre Parcours'),
  ctaKicker: optionalText(40, 'Le surtitre Collaboration'),
  ctaTitle: trimmed(3, 200, 'Le titre Collaboration'),
  ctaText: optionalText(500, 'Le texte Collaboration'),
  ctaBenefits: z.array(z.string().trim().min(1).max(200)).max(8, '8 atouts maximum.').default([]),
  ctaButtonLabel: trimmed(2, 40, 'Le libellé du bouton devis'),
  contactTitle: trimmed(3, 120, 'Le titre Contact'),
  contactIntro: optionalText(500, 'Le texte Contact'),
  email: emailSchema("L'adresse e-mail de contact", false),
  phone: optionalText(40, 'Le téléphone'),
  location: optionalText(100, 'La localisation'),
  footerText: optionalText(400, 'Le texte du pied de page'),
  legalText: optionalText(8000, 'Les mentions légales'),
  seoTitle: optionalText(90, 'Le titre SEO'),
  seoDescription: optionalText(200, 'La description SEO'),
})
export type Profile = z.infer<typeof profileSchema>

export const skillsSchema = z.object({
  kicker: optionalText(40, 'Le surtitre Technologies'),
  title: trimmed(3, 120, 'Le titre Technologies'),
  subtitle: optionalText(400, 'Le sous-titre Technologies'),
  groups: z
    .array(
      z.object({
        id: itemId,
        icon: z.enum(valuesOf(TECH_GROUP_ICONS), { error: 'Icône de groupe invalide.' }),
        title: trimmed(2, 80, 'Le titre du groupe'),
        description: optionalText(240, 'La description du groupe'),
        items: z
          .array(
            z.object({
              id: itemId,
              name: trimmed(1, 60, "Le nom de l'outil"),
              note: optionalText(60, "La précision de l'outil"),
            }),
          )
          .max(40, '40 éléments maximum par groupe.')
          .default([]),
      }),
    )
    .min(1, 'Ajoutez au moins un groupe de technologies.')
    .max(8, '8 groupes maximum.'),
})
export type Skills = z.infer<typeof skillsSchema>

export const timelineSchema = z.object({
  kicker: optionalText(40, 'Le surtitre Parcours'),
  title: trimmed(3, 120, 'Le titre Parcours'),
  subtitle: optionalText(400, 'Le sous-titre Parcours'),
  items: z
    .array(
      z.object({
        id: itemId,
        period: trimmed(2, 60, 'La période'),
        title: trimmed(2, 120, "L'intitulé"),
        organization: optionalText(120, "L'organisation"),
        description: optionalText(1200, 'La description'),
        tag: optionalText(40, 'Le tag'),
      }),
    )
    .max(30, '30 étapes maximum.')
    .default([]),
})
export type Timeline = z.infer<typeof timelineSchema>

export const socialsSchema = z.object({
  items: z
    .array(
      z.object({
        id: itemId,
        label: trimmed(2, 40, 'Le libellé du réseau'),
        url: linkSchema().refine((value) => value !== '', 'Le lien est requis.'),
        icon: z.enum(valuesOf(SOCIAL_ICONS), { error: 'Icône de réseau invalide.' }),
      }),
    )
    .max(15, '15 réseaux maximum.')
    .default([]),
})
export type Socials = z.infer<typeof socialsSchema>

export const contentSchemas = {
  profile: profileSchema,
  skills: skillsSchema,
  timeline: timelineSchema,
  socials: socialsSchema,
} as const

export type ContentKey = keyof typeof contentSchemas
export const CONTENT_KEYS = Object.keys(contentSchemas) as ContentKey[]

export type SiteContent = {
  profile: Profile
  skills: Skills
  timeline: Timeline
  socials: Socials
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(200, 'Adresse e-mail trop longue.').pipe(z.email('Adresse e-mail invalide.')),
  password: z.string().min(1, 'Le mot de passe est requis.').max(200, 'Mot de passe trop long.'),
})

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Le mot de passe actuel est requis.').max(200),
    newPassword: z
      .string()
      .min(10, 'Le nouveau mot de passe doit contenir au moins 10 caractères.')
      .max(200, 'Le nouveau mot de passe est trop long.'),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'Le nouveau mot de passe doit être différent du mot de passe actuel.',
    path: ['newPassword'],
  })

export const messagePatchSchema = z
  .object({
    isRead: z.boolean().optional(),
    status: z.enum(valuesOf(MESSAGE_STATUSES), { error: 'Statut de demande invalide.' }).optional(),
  })
  .refine((data) => data.isRead !== undefined || data.status !== undefined, {
    message: 'Aucune modification fournie.',
  })
export type MessagePatch = z.infer<typeof messagePatchSchema>

export type Message = {
  id: number
  fullName: string
  email: string
  subject: string
  requestType: string
  message: string
  budget: string
  deadline: string
  status: string
  isRead: boolean
  createdAt: string
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.') || '_form'
    if (!fields[key]) fields[key] = issue.message
  }
  return fields
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}
