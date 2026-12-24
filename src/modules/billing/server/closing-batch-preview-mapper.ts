import { getRegenerationError } from '@/modules/billing/domain/closing-cycle-rules';

export interface PreviewBatchEntry {
  readonly integratorId: string;
  readonly name: string;
  readonly settlementDay: number | null;
  readonly currentVersion: number | null;
  readonly reason: string | null;
}

export interface ClosingBatchPreview {
  readonly eligible: readonly PreviewBatchEntry[];
  readonly blocked: readonly PreviewBatchEntry[];
  readonly totalIntegrators: number;
  readonly truncated: boolean;
}

export function classifyIntegrator(
  org: { readonly id: string; readonly name: string; readonly settlementDay: number | null },
  latest: { readonly id: string; readonly version: number; readonly status: string; readonly cutoffDate: Date | null } | null,
  openDisputes: number,
  now: Date,
): PreviewBatchEntry {
  if (org.settlementDay === null) {
    return {
      integratorId: org.id,
      name: org.name,
      settlementDay: null,
      currentVersion: latest?.version ?? null,
      reason: 'Integrador sem dia de acerto cadastrado.',
    };
  }
  const reason = getRegenerationError({ latest, openDisputes, now });
  return {
    integratorId: org.id,
    name: org.name,
    settlementDay: org.settlementDay,
    currentVersion: latest?.version ?? null,
    reason,
  };
}
