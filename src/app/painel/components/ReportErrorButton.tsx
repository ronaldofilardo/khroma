'use client';

import { useState, useTransition } from 'react';
import { usePathname } from 'next/navigation';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { Label } from '@/design-system/typography/label';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { useToast } from '@/design-system/feedback/toast-context';
import { submitErrorReportAction } from '@/modules/error-reports/server/error-report-action';

/**
 * Botão persistente de reporte de erro (sem captura de imagem — Zero Imagem/LGPD).
 * Enfileira contexto técnico e descrição no servidor para o SUPORTE.
 */
export function ReportErrorButton() {
  const pathname = usePathname();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleClose() {
    setOpen(false);
    setFeedback(null);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    const viewport = `${window.innerWidth}x${window.innerHeight}`;

    startTransition(async () => {
      const result = await submitErrorReportAction({
        description,
        route: pathname || '/',
        viewport,
      });

      if (result.success) {
        setDescription('');
        setOpen(false);
        showToast(`Erro reportado (protocolo ${result.correlationId.slice(0, 8)}).`, 'success');
        return;
      }

      setFeedback(result.message);
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8 text-xs"
        onClick={() => setOpen(true)}
        aria-label="Reportar erro desta tela"
      >
        Reportar erro
      </Button>

      <Modal
        isOpen={open}
        onClose={handleClose}
        title="Reportar erro"
        description="Enviamos apenas sua descrição e o endereço desta tela, sem captura de imagem."
        size="md"
        confirmOnDismiss={description.trim().length > 0}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <p className="text-xs text-[var(--text-secondary)]">Tela atual: {pathname}</p>
          <div className="flex flex-col gap-1">
            <Label htmlFor="error-report-description">Descrição do erro</Label>
            <textarea
              id="error-report-description"
              required
              minLength={5}
              maxLength={1000}
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Descreva o que você tentava fazer e o que aconteceu…"
              className={INPUT_CLASS}
            />
          </div>
          {feedback !== null && (
            <p className="text-xs text-[var(--status-danger-text)]" role="alert">
              {feedback}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={isPending} aria-busy={isPending}>
              {isPending ? 'Enviando…' : 'Enviar reporte'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
