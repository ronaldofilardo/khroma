import Link from 'next/link';
import { tryAuthenticateRequest } from '@/server/authenticate';
import { PageHero } from './components/page-hero';
import { AcademyIcon } from './components/icons';
import { ProfilesSection, ResourcesSection, RoadmapSection, SupportSection } from './components/home-sections';

/** Home pública do Academy: jornada guiada + escolha de perfil + recursos. */
export default async function AcademyHomePage() {
  const session = await tryAuthenticateRequest({ touchSession: false });
  const showSupportManual = session?.role === 'SUPORTE';

  return (
    <>
      <PageHero
        kicker="KHROMA CRM"
        title="KHROMA Academy"
        description="Tudo o que você precisa fazer em cada aba, menu e função do painel — em um manual por perfil. Escolha seu papel, siga a jornada e resolva dúvidas sem sair daqui."
        pills={['Acesso público', `${showSupportManual ? '6' : '5'} perfis`, 'Atualizado com o sistema']}
      >
        <div className="flex flex-wrap gap-3">
          <Link href="#perfis" className="academy-btn academy-btn-primary">
            <AcademyIcon name="graduation" className="h-4 w-4" />
            Escolher meu perfil
          </Link>
          <Link href="#jornada" className="academy-btn academy-btn-ghost">
            <AcademyIcon name="play" className="h-4 w-4" />
            Ver a jornada guiada
          </Link>
        </div>
      </PageHero>

      <div className="space-y-12 px-5 py-10 sm:px-8 lg:px-12">
        <RoadmapSection />
        <ProfilesSection showSupportManual={showSupportManual} />
        <ResourcesSection />
        <SupportSection />

        <footer className="border-t border-[var(--academy-border)] pt-6 text-xs text-[var(--academy-text-3)]">
          <p>
            KHROMA Academy ·{' '}
            <Link href="/painel" className="hover:text-[var(--academy-text-2)] hover:underline">
              Ir para o sistema
            </Link>
          </p>
        </footer>
      </div>
    </>
  );
}
