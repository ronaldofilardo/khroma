import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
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

  return executeTenantTransaction(session, 'config:policy:manage', async (tx) => {
    const rows = await tx.supportDeadlineConfig.findMany({
      orderBy: { version: 'desc' },
      select: {
        id: true,
        version: true,
        contestationDays: true,
        minDaysBeforeDue: true,
        validFrom: true,
        validTo: true,
      },
    });
    const nowMs = Date.now();
    return rows.map((row) => ({
      id: row.id,
      version: row.version,
      contestationDays: row.contestationDays,
      minDaysBeforeDue: row.minDaysBeforeDue,
      validFrom: row.validFrom.toISOString(),
      validTo: row.validTo ? row.validTo.toISOString() : null,
      vigent: row.validFrom.getTime() <= nowMs && (row.validTo === null || row.validTo.getTime() > nowMs),
    }));
  });
}
