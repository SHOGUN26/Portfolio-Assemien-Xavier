export type Option<T extends string = string> = { value: T; label: string };

export const REQUEST_TYPES = [
  { value: 'devis', label: 'Demande de devis' },
  { value: 'projet', label: "Développement d'un projet" },
  { value: 'collaboration', label: 'Collaboration' },
  { value: 'question', label: 'Question technique' },
  { value: 'autre', label: 'Autre' },
] as const satisfies readonly Option[];

export const MESSAGE_STATUSES = [
  { value: 'nouveau', label: 'Nouveau' },
  { value: 'en-cours', label: 'En cours' },
  { value: 'traite', label: 'Traité' },
  { value: 'archive', label: 'Archivé' },
] as const satisfies readonly Option[];

export const PROJECT_STATUSES = [
  { value: 'en-developpement', label: 'En développement' },
  { value: 'termine', label: 'Terminé' },
  { value: 'prototype', label: 'Prototype' },
] as const satisfies readonly Option[];

export const TECH_GROUP_ICONS = [
  { value: 'code', label: 'Code' },
  { value: 'layers', label: 'Frameworks' },
  { value: 'wrench', label: 'Outils' },
  { value: 'database', label: 'Base de données' },
  { value: 'cloud', label: 'Cloud / Déploiement' },
  { value: 'terminal', label: 'Terminal' },
  { value: 'palette', label: 'Design' },
] as const satisfies readonly Option[];

export const SOCIAL_ICONS = [
  { value: 'github', label: 'GitHub' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'mail', label: 'E-mail' },
  { value: 'globe', label: 'Site web' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'twitter', label: 'X / Twitter' },
  { value: 'message', label: 'Messagerie' },
] as const satisfies readonly Option[];

export type RequestType = (typeof REQUEST_TYPES)[number]['value'];
export type MessageStatus = (typeof MESSAGE_STATUSES)[number]['value'];
export type ProjectStatus = (typeof PROJECT_STATUSES)[number]['value'];
export type TechGroupIcon = (typeof TECH_GROUP_ICONS)[number]['value'];
export type SocialIcon = (typeof SOCIAL_ICONS)[number]['value'];

export function labelOf<T extends string>(options: readonly Option<T>[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value;
}
