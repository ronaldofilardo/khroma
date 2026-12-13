'use client';

import type { ReactNode } from 'react';
import { useIsDesktopNav, useNavDrawer } from '@/app/painel/components/nav-drawer-context';

/** Bloqueia foco no conteúdo principal enquanto o drawer mobile estiver aberto. */
export function PainelShellContent({ children }: { readonly children: ReactNode }) {
  const { isOpen } = useNavDrawer();
  const isDesktop = useIsDesktopNav();

  return (
    <div inert={isOpen && !isDesktop} className="flex min-w-0 flex-1 flex-col">
      {children}
    </div>
  );
}
