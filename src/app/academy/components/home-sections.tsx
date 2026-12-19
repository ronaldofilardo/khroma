import Link from 'next/link';
import { AcademyIcon } from './icons';
import { Callout, Section, Steps } from './blocks-text';
import { Cards } from './blocks-data';
import { PUBLIC_NAV, PUBLIC_PROFILES, ROADMAP, SUPPORT, SUPPORT_PROFILE } from '../content/nav';

/** Jornada guiada em 6 passos, com link direto ao recurso certo. */
export function RoadmapSection() {
  return (
    <Section id="jornada" title="Jornada guiada (do zero ao domínio do sistema)">
      <p className="max-w-3xl text-sm leading-relaxed text-[var(--academy-text-2)]">
        Seis passos que cobrem a ponta a ponta de qualquer perfil. Cada passo leva direto ao manual ou ao recurso certo.
      </p>
      <div className="academy-card max-w-3xl p-5">
        <Steps items={ROADMAP.map((step) => ({ title: step.title, description: step.description, href: step.href }))} />
      </div>
    </Section>
  );
}

/** Cards dos manuais por perfil (SUPORTE visível apenas para sessão SUPORTE). */
export function ProfilesSection({ showSupportManual }: { showSupportManual: boolean }) {
  const profiles = showSupportManual ? [SUPPORT_PROFILE, ...PUBLIC_PROFILES] : PUBLIC_PROFILES;

  return (
    <Section id="perfis" title="Manuais por perfil">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {profiles.map((profile) => (
          <Link
            key={profile.slug}
            href={`/academy/${profile.slug}`}
            className="academy-card academy-card-interactive academy-rise flex flex-col gap-2 p-5"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-[var(--academy-radius-md)] bg-[var(--academy-accent-soft)]">
              <AcademyIcon name={profile.icon} className="h-5 w-5 text-[var(--academy-accent-text)]" />
            </span>
            <span className="font-semibold">{profile.label}</span>
            <span className="text-sm leading-relaxed text-[var(--academy-text-2)]">{profile.tagline}</span>
            <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-medium text-[var(--academy-accent-text)]">
              Abrir manual <AcademyIcon name="arrow-right" className="h-4 w-4" />
            </span>
          </Link>
        ))}
      </div>
    </Section>
  );
}

const RESOURCE_HINTS: Record<string, string> = {
  glossario: 'Todos os termos do sistema explicados em linguagem simples.',
  modelos: 'Mensagens prontas para atendimento — copie e adapte.',
  atendimento: 'Canais de atendimento e perguntas frequentes.',
};

/** Cards dos recursos de apoio (glossário, modelos, atendimento). */
export function ResourcesSection() {
  const resources = PUBLIC_NAV.filter((navEntry) => navEntry.group === 'recursos');
  return (
    <Section id="recursos" title="Recursos de apoio">
      <Cards
        items={resources.map((navEntry) => ({
          title: navEntry.label,
          description: RESOURCE_HINTS[navEntry.slug] ?? 'Recurso de apoio do Academy.',
          href: `/academy/${navEntry.slug}`,
          icon: navEntry.icon,
        }))}
      />
    </Section>
  );
}

/** Canais de suporte + convite ao onboarding. */
export function SupportSection() {
  return (
    <Section id="suporte" title="Contatos & apoio">
      <div className="grid gap-3 sm:grid-cols-3">
        {SUPPORT.map((channel) => (
          <div key={channel.label} className="academy-card p-5">
            <p className="text-sm font-semibold text-[var(--academy-text)]">{channel.label}</p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--academy-text-2)]">{channel.description}</p>
            {channel.href ? (
              <Link
                href={channel.href}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[var(--academy-accent-text)] hover:underline"
              >
                {channel.value} <AcademyIcon name="arrow-right" className="h-4 w-4" />
              </Link>
            ) : null}
          </div>
        ))}
      </div>
      <Callout
        tone="accent"
        title="Primeira vez por aqui?"
        text="Comece pelo manual do seu perfil e conclua o checklist de boas-vindas exibido na home do painel — ele mostra exatamente o que falta configurar."
      />
    </Section>
  );
}
