import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { getOrganizationHeaderInfo } from '@/modules/hierarchy/server/hierarchy-summary-read-service';
import { Sidebar } from '@/app/painel/components/sidebar';
import { PainelHeader } from '@/app/painel/components/painel-header';
import { PainelShellContent } from '@/app/painel/components/painel-shell-content';
import { NavDrawerProvider } from '@/app/painel/components/nav-drawer-context';
import { EstoquistaHeader } from '@/app/painel/components/EstoquistaHeader';
import { EstoquistaFooter } from '@/app/painel/components/EstoquistaFooter';
import { ToastProvider } from '@/design-system/feedback/toast-context';
import { ToastContainer } from '@/design-system/feedback/toast-container';
import { listPendingAcceptances } from '@/modules/compliance/server/acceptance-service';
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

  const pendingAcceptances = await listPendingAcceptances(session);
  if (pendingAcceptances.length > 0) {
    return <AcceptanceGate documents={pendingAcceptances} />;
  }

  const organization = await getOrganizationHeaderInfo(session);

  if (session.role === 'ESTOQUISTA') {
    return (
      <ToastProvider>
        <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)]">
          <EstoquistaHeader
            organizationName={organization?.name}
            userEmail={session.email}
          />
          <main className="mx-auto w-full max-w-4xl flex-1 p-4 md:p-6">{children}</main>
          <EstoquistaFooter />
        </div>
        <AcademyWelcomeModal userId={session.userId} userRole={session.role} />
        <ToastContainer />
      </ToastProvider>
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
