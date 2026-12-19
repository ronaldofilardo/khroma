/**
 * Tipos compartilhados do Academy (sem imports de runtime — evita ciclos).
 */

export type AcademyIconName =
  | 'life-buoy'
  | 'briefcase'
  | 'users'
  | 'handshake'
  | 'clipboard'
  | 'scan'
  | 'book'
  | 'file-text'
  | 'help'
  | 'sparkles'
  | 'shield'
  | 'check'
  | 'alert'
  | 'copy'
  | 'chevron-down'
  | 'arrow-right'
  | 'arrow-left'
  | 'home'
  | 'menu'
  | 'x'
  | 'graduation'
  | 'play'
  | 'split'
  | 'package'
  | 'history'
  | 'calculator'
  | 'inbox';

export type Tone = 'accent' | 'trust' | 'ok' | 'warn';

export type StepData = {
  title: string;
  description?: string;
  hint?: string;
  href?: string;
};

export type DefinitionData = {
  term: string;
  definition: string;
};

export type CardData = {
  title: string;
  description: string;
  href?: string;
  icon?: AcademyIconName;
};

export type FaqData = {
  question: string;
  answer: string;
};

export type Block =
  | { type: 'paragraphs'; items: readonly string[] }
  | { type: 'steps'; items: readonly StepData[] }
  | { type: 'callout'; tone?: Tone; title?: string; text: string }
  | { type: 'checklist'; title?: string; items: readonly string[] }
  | { type: 'defgrid'; title?: string; items: readonly DefinitionData[] }
  | { type: 'table'; caption?: string; columns: readonly string[]; rows: readonly (readonly string[])[] }
  | { type: 'cards'; items: readonly CardData[] }
  | { type: 'faq'; items: readonly FaqData[] }
  | { type: 'copy'; label: string; text: string };

export type NavGroupId = 'perfis' | 'recursos';

export interface NavItem {
  slug: string;
  label: string;
  icon: AcademyIconName;
  group: NavGroupId;
}

export interface RoadmapStep {
  title: string;
  description: string;
  href: string;
}

export interface SupportChannel {
  label: string;
  value: string;
  description: string;
  href?: string;
}

export interface ProfileCard {
  slug: string;
  label: string;
  tagline: string;
  icon: AcademyIconName;
}

export interface AcademySection {
  /** Âncora usada pelo ROADMAP e pelo sumário (`#id`). */
  id: string;
  title: string;
  blocks: readonly Block[];
}

export interface AcademyPage {
  slug: string;
  kind: 'profile' | 'resource';
  title: string;
  description: string;
  icon: AcademyIconName;
  pills?: readonly string[];
  summary?: string;
  sections: readonly AcademySection[];
}
