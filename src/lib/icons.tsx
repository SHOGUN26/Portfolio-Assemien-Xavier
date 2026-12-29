import {
  Cloud,
  CodeXml,
  Database,
  Github,
  Globe,
  Instagram,
  Layers,
  Linkedin,
  Mail,
  MessageCircle,
  Palette,
  Terminal,
  Twitter,
  Wrench,
  Youtube,
  type LucideIcon,
} from 'lucide-react'

export const TECH_GROUP_ICONS: Record<string, LucideIcon> = {
  code: CodeXml,
  layers: Layers,
  wrench: Wrench,
  database: Database,
  cloud: Cloud,
  terminal: Terminal,
  palette: Palette,
}

export const SOCIAL_ICONS: Record<string, LucideIcon> = {
  github: Github,
  linkedin: Linkedin,
  mail: Mail,
  globe: Globe,
  instagram: Instagram,
  youtube: Youtube,
  twitter: Twitter,
  message: MessageCircle,
}
