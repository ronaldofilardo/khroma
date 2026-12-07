import Link from 'next/link';

/** Aviso orientativo sobre contratação de softwares e licenças (Item 2.2 — Opção A). */
export function SoftwareLicensingNotice() {
  return (
    <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-4 text-xs text-[var(--color-text-secondary)]">
      <strong className="text-sky-400 block mb-1">ℹ️ Softwares e Licenças Khroma</strong>
      <p>
        Softwares e licenças não são solicitados como remessa física de hardware. Para contratar ou
        vincular serviços de software Khroma, acesse a ficha do cliente em{' '}
        <Link href="/painel/consumidores" className="font-semibold text-sky-400 underline hover:text-sky-300">
          Clientes
        </Link>
        .
      </p>
    </div>
  );
}
