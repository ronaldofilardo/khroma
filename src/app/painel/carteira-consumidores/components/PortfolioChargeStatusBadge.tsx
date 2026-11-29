export function PortfolioChargeStatusBadge({ status }: { readonly status: string | null }) {
  if (!status) {
    return <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">Sem cobrança</span>;
  }
  if (status === 'PAGA') {
    return <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">Em dia</span>;
  }
  if (status === 'VENCIDA') {
    return <span className="rounded bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-800">Inadimplente</span>;
  }
  return <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">{status}</span>;
}
