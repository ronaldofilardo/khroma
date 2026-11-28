'use client';

import type { FC } from 'react';

interface StatusBadgeProps {
  readonly status: string;
}

export const StatusBadge: FC<StatusBadgeProps> = ({ status }) => {
  if (status === 'LIGADO') {
    return (
      <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-xs font-medium text-emerald-400">
        LICENÇA LIGADA
      </span>
    );
  }
  return (
    <span className="rounded bg-zinc-500/15 border border-zinc-500/30 px-1.5 py-0.5 text-xs font-medium text-zinc-400">
      DESLIGADO (não cobrado)
    </span>
  );
};