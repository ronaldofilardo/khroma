export type IntegratorOperationalStatus =
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'DEPARTED'
  | 'CUSTODY_ACTIVE'
  | 'CUSTODY_DEPARTED';

export type IntegratorStatusFilter =
  | 'ALL'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'DEPARTED'
  | 'BLOCKED'
  | 'NO_SETTLEMENT_DAY'
  | 'IN_CUSTODY';

export interface IntegratorStatusSummary {
  readonly status: IntegratorOperationalStatus;
  readonly isBlocked: boolean;
  readonly hasSettlementDay: boolean;
  readonly titularName: string;
  readonly titularEmail: string;
}

type StatusUser = { readonly fullName: string; readonly email: string; readonly role?: string; readonly status?: string };

const DIRECT_STATUS: Readonly<Record<string, IntegratorOperationalStatus>> = {
  DEPARTED: 'DEPARTED',
  SUSPENDED: 'SUSPENDED',
  IN_CUSTODY: 'CUSTODY_DEPARTED',
};

/** Deriva o status operacional do integrador a partir do titular INTEGRADOR, custódia e bloqueio. */
export function resolveIntegratorOperationalStatus(input: {
  readonly users: readonly StatusUser[];
  readonly inCustody?: boolean;
  readonly isBlocked?: boolean;
  readonly settlementDay?: number | null;
}): IntegratorStatusSummary {
  const titular = input.users.find((usr) => usr.role === 'INTEGRADOR') ?? input.users[0];
  const userStatus = titular?.status ?? 'ACTIVE';
  const custodyStatus =
    userStatus === 'DEPARTED' || userStatus === 'SUSPENDED' || userStatus === 'IN_CUSTODY'
      ? 'CUSTODY_DEPARTED'
      : 'CUSTODY_ACTIVE';
  const status = input.inCustody ? custodyStatus : (DIRECT_STATUS[userStatus] ?? 'ACTIVE');

  return {
    status,
    isBlocked: input.isBlocked === true,
    hasSettlementDay: input.settlementDay !== null && input.settlementDay !== undefined,
    titularName: titular?.fullName ?? 'Sem titular',
    titularEmail: titular?.email ?? '-',
  };
}

export function matchesIntegratorStatusFilter(
  summary: IntegratorStatusSummary,
  filter: IntegratorStatusFilter,
): boolean {
  if (filter === 'ALL') return true;
  if (filter === 'BLOCKED') return summary.isBlocked;
  if (filter === 'NO_SETTLEMENT_DAY') return !summary.hasSettlementDay;
  if (filter === 'IN_CUSTODY') return summary.status === 'CUSTODY_ACTIVE' || summary.status === 'CUSTODY_DEPARTED';
  return summary.status === filter;
}
