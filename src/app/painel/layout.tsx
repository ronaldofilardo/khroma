import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { getCachedPainelBootstrap } from '@/modules/hierarchy/server/painel-bootstrap-service';
import { Sidebar } from '@/app/painel/components/sidebar';
import { PainelHeader } from '@/app/painel/components/painel-header';
import { PainelShellContent } from '@/app/painel/components/painel-shell-content';
import { NavDrawerProvider } from '@/app/painel/components/nav-drawer-context';
import { EstoquistaHeader } from '@/app/painel/components/EstoquistaHeader';
import { EstoquistaFooter } from '@/app/painel/components/EstoquistaFooter';
import { ProcessadorHeader } from '@/app/painel/components/ProcessadorHeader';
import { OperationalShell } from '@/app/painel/components/OperationalShell';
import { ToastProvider } from '@/design-system/feedback/toast-context';
import { ToastContainer } from '@/design-system/feedback/toast-container';
import { AcceptanceGate } from '@/app/painel/components/acceptance-gate';
import { AcademyWelcomeModal } from '@/app/painel/components/academy-welcome-modal';

export default async function PainelLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  const { pendingAcceptances, organization, unreadNotificationCount } =
    await getCachedPainelBootstrap(session);
  if (pendingAcceptances.length > 0) {
    return <AcceptanceGate documents={pendingAcceptances} />;
  }

  if (session.role === 'ESTOQUISTA') {
    return (
      <OperationalShell
        header={<EstoquistaHeader organizationName={organization?.name} userEmail={session.email} />}
        footer={<EstoquistaFooter />}
        modal={<AcademyWelcomeModal userId={session.userId} userRole={session.role} />}
      >
        {children}
      </OperationalShell>
    );
  }

  if (session.role === 'PROCESSADOR') {
    return (
      <OperationalShell
        maxWidthClass="max-w-6xl"
        header={<ProcessadorHeader organizationName={organization?.name} userEmail={session.email} />}
      >
        {children}
      </OperationalShell>
    );
  }

  return (
    <ToastProvider>
      <NavDrawerProvider>
        <div className="flex min-h-dvh bg-[var(--surface-canvas)]">
          <Sidebar
            userRole={session.role}
            organizationName={organization?.name}
            isDistributor={organization?.isDistributor}
          />
          <PainelShellContent>
            <PainelHeader
              userEmail={session.email}
              userRole={session.role}
              organizationName={organization?.name}
              isDistributor={organization?.isDistributor}
              initialNotificationCount={unreadNotificationCount}
            />
            <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
              <div className="mx-auto w-full max-w-[1440px]">{children}</div>
            </main>
          </PainelShellContent>
        </div>
      </NavDrawerProvider>
      <AcademyWelcomeModal userId={session.userId} userRole={session.role} />
      <ToastContainer />
    </ToastProvider>
  );
}
