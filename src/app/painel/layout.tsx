import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { getOrganizationHeaderInfo } from '@/modules/hierarchy/server/hierarchy-summary-read-service';
import { Sidebar } from '@/app/painel/components/sidebar';
import { PainelHeader } from '@/app/painel/components/painel-header';
import { EstoquistaHeader } from '@/app/painel/components/EstoquistaHeader';
import { EstoquistaFooter } from '@/app/painel/components/EstoquistaFooter';
import { ToastProvider } from '@/design-system/feedback/toast-context';
import { ToastContainer } from '@/design-system/feedback/toast-container';

export default async function PainelLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  const organization = await getOrganizationHeaderInfo(session);

  if (session.role === 'ESTOQUISTA') {
    return (
      <ToastProvider>
        <div className="flex min-h-screen flex-col bg-[var(--color-surface)]">
          <EstoquistaHeader
            organizationName={organization?.name}
            userEmail={session.email}
          />
          <main className="flex-1 p-4 md:p-6 mx-auto w-full max-w-4xl">{children}</main>
          <EstoquistaFooter />
        </div>
        <ToastContainer />
      </ToastProvider>
    );
  }

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col md:flex-row bg-[var(--color-surface)]">
        <Sidebar
          userEmail={session.email}
          userRole={session.role}
          organizationName={organization?.name}
          isDistributor={organization?.isDistributor}
        />
        <div className="flex flex-1 flex-col min-w-0">
          <PainelHeader
            userEmail={session.email}
            userRole={session.role}
            organizationName={organization?.name}
            isDistributor={organization?.isDistributor}
          />
          <main className="flex-1 overflow-y-auto p-6 md:p-8">{children}</main>
        </div>
      </div>
      <ToastContainer />
    </ToastProvider>
  );
}
