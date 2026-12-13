import Link from 'next/link';

/** Aviso orientativo sobre contratação de softwares e licenças (Item 2.2 — Opção A). */
export function SoftwareLicensingNotice() {
  return (
    <div className="rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-4 text-xs text-[var(--color-text-secondary)]">
      <strong className="text-[var(--status-info-text)] block mb-1">ℹ️ Softwares e Licenças Khroma</strong>
      <p>
        Softwares e licenças não são solicitados como remessa física de hardware. Para contratar ou
        vincular serviços de software Khroma, acesse a ficha do cliente em{' '}
        <Link href="/painel/consumidores" className="font-semibold text-[var(--status-info-text)] underline hover:text-[var(--status-info-text)]">
          Clientes
        </Link>
        .
      </p>
    </div>
  );
}
