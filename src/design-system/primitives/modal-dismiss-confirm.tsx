'use client';

import { useEffect, useId, useRef } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';

/** Confirmação de descarte exibida sobre o modal quando há dados em edição. */
export function ModalDismissConfirm({
  onCancel,
  onConfirm,
}: {
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
  }, []);

  return (
    <div
      ref={panelRef}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
      className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-t-xl bg-[var(--surface-overlay)]/95 p-6 text-center backdrop-blur-xs sm:rounded-xl"
    >
      <div id={titleId}>
        <Heading as="h4" variant="h4" className="text-sm font-bold">
          Descartar alterações?
        </Heading>
      </div>
      <div id={descId} className="mt-1 max-w-xs">
        <Text variant="caption" tone="secondary">
          Os dados preenchidos serão perdidos. Deseja realmente fechar este formulário?
        </Text>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Continuar editando
        </Button>
        <Button type="button" variant="danger" size="sm" onClick={onConfirm}>
          Sim, descartar
        </Button>
      </div>
    </div>
  );
}
