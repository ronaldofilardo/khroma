import Link from 'next/link';

/** Aviso orientativo sobre contratação de softwares e licenças (Item 2.2 — Opção A). */
export function SoftwareLicensingNotice() {
  return (
    <div className="rounded-lg border border-[var(--border-default)] border-l-2 border-l-[var(--status-info-text)] bg-[var(--surface-card)] p-4 text-xs text-[var(--text-secondary)]">
      <strong className="mb-1 block text-[var(--status-info-text)]">Softwares e Licenças Khroma</strong>
      <p>
        Softwares e licenças não são solicitados como remessa física de hardware. Para contratar ou
        vincular serviços de software Khroma, acesse a ficha do cliente em{' '}
        <Link href="/painel/consumidores" className="font-semibold text-[var(--accent-brand-text)] underline">
          Clientes
        </Link>
        .
      </p>
    </div>
  );
}
