import { assertAuthorized } from '@/server/authorize';
import { getCachedSupportDeadlineConfigs } from '@/server/global-config-cache';
import type { Session } from '@/server/session';

export interface DeadlineConfigDto {
  readonly id: string;
  readonly version: number;
  readonly contestationDays: number;
  readonly minDaysBeforeDue: number;
  readonly validFrom: string;
  readonly validTo: string | null;
  readonly vigent: boolean;
}

/** Lista o histórico de vigências dos prazos de fechamento configurados pelo SUPORTE. */
export async function listSupportDeadlineConfigs(session: Session): Promise<DeadlineConfigDto[]> {
  assertAuthorized(session, 'config:policy:manage');
  const rows = await getCachedSupportDeadlineConfigs();
  const nowMs = Date.now();
  return rows.map((row) => {
    const validFromMs = Date.parse(row.validFromIso);
    const validToMs = row.validToIso ? Date.parse(row.validToIso) : null;
    return {
      id: row.id,
      version: row.version,
      contestationDays: row.contestationDays,
      minDaysBeforeDue: row.minDaysBeforeDue,
      validFrom: row.validFromIso,
      validTo: row.validToIso,
      vigent: validFromMs <= nowMs && (validToMs === null || validToMs > nowMs),
    };
  });
}
