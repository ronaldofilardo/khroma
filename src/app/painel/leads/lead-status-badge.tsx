'use client';

export function getStatusBadge(status: string) {
  switch (status) {
    case 'ASSIGNED':
      return (
        <span className="inline-flex items-center rounded bg-blue-500/15 border border-blue-500/30 px-2 py-0.5 text-xs font-semibold text-blue-400">
          Atribuído
        </span>
      );
    case 'UNROUTED':
      return (
        <span className="inline-flex items-center rounded bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-xs font-semibold text-amber-400">
          Sem Rota
        </span>
      );
    case 'CONVERTED':
      return (
        <span className="inline-flex items-center rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-xs font-semibold text-emerald-400">
          ✓ Convertido
        </span>
      );
    case 'DISCARDED':
      return (
        <span className="inline-flex items-center rounded bg-zinc-500/15 border border-zinc-500/30 px-2 py-0.5 text-xs font-semibold text-zinc-400">
          ✕ Descartado
        </span>
      );
    case 'DUPLICATE':
      return (
        <span className="inline-flex items-center rounded bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 text-xs font-semibold text-purple-400">
          Duplicado
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded bg-zinc-500/15 border border-zinc-500/30 px-2 py-0.5 text-xs font-semibold text-zinc-400">
          {status}
        </span>
      );
  }
}
