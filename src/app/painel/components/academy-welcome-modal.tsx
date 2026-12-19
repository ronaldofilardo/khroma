'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Modal } from '@/design-system/primitives/modal';
import { Button } from '@/design-system/primitives/button';
import {
  getAcademyHrefForRole,
  getAcademyWelcomeStorageKey,
} from '@/app/painel/components/academy-links';

type AcademyWelcomeModalProps = {
  readonly userId: string;
  readonly userRole: string;
};

/** Aviso inicial no painel oferecendo acesso ao manual do perfil no Academy. */
export function AcademyWelcomeModal({ userId, userRole }: AcademyWelcomeModalProps) {
  const currentPathname = usePathname();
  const storageKey = getAcademyWelcomeStorageKey(userId);
  const [isOpen, setIsOpen] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);

  useEffect(() => {
    try {
      const dismissed = window.localStorage.getItem(storageKey) === '1';
      if (!dismissed) setIsOpen(true);
    } catch {
      setStorageUnavailable(true);
      setIsOpen(true);
    }
  }, [storageKey]);

  function persistPreferenceIfChecked() {
    if (!dontShowAgain) return;
    try {
      window.localStorage.setItem(storageKey, '1');
    } catch {
      setStorageUnavailable(true);
    }
  }

  function closeModal() {
    persistPreferenceIfChecked();
    setIsOpen(false);
  }

  const academyHref = getAcademyHrefForRole(userRole, currentPathname);

  return (
    <Modal
      isOpen={isOpen}
      onClose={closeModal}
      title="Bem-vindo ao KHROMA CRM"
      description="Conheça o KHROMA Academy com o passo a passo completo do seu perfil."
      confirmOnDismiss={false}
      size="md"
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          No Academy você encontra um guia visual e objetivo com o que fazer em cada aba, menu e função do painel
          conforme o seu papel no sistema.
        </p>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(event) => setDontShowAgain(event.target.checked)}
            className="h-4 w-4 rounded border border-[var(--border-default)] accent-[var(--accent-brand)]"
          />
          <span>Não mostrar novamente</span>
        </label>

        {storageUnavailable ? (
          <p className="text-xs text-[var(--text-muted)]">
            Não foi possível salvar essa preferência neste navegador.
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={closeModal}>
            Fechar
          </Button>
          <Link
            href={academyHref}
            onClick={closeModal}
            className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-[var(--space-4)] py-[var(--space-2)] text-sm font-medium text-[var(--color-primary-contrast)] transition-colors hover:bg-[var(--color-primary-hover)]"
          >
            Ir para o Academy →
          </Link>
        </div>
      </div>
    </Modal>
  );
}
