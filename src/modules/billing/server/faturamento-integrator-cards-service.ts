import { assertAuthorized } from '@/server/authorize';
import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { hashDocument, normalizeDocument } from '@/lib/encrypt';
import { queryIntegratorCardsRaw, type IntegratorCardsWhere } from './faturamento-integrator-cards-repository';
import { buildIntegratorBillingCard, type IntegratorBillingCardDto } from './faturamento-integrator-cards-mapper';

export type { IntegratorBillingCardDto };

export interface IntegratorCardFilters {
  readonly period?: string;
  readonly search?: string;
  readonly managerId?: string;
  readonly settlementDay?: string;
  readonly cardStatus?: string;
}

function resolveTodayDaySaoPaulo(): number {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', day: '2-digit' }).format(new Date());
  return Number(parts);
}

function buildWhereFilter(filters: IntegratorCardFilters): IntegratorCardsWhere {
  const rawSearch = filters.search?.trim() ?? '';
  const digits = normalizeDocument(rawSearch);
  const useHash = digits.length === 14 && Boolean(process.env.FIELD_HASH_PEPPER);

  let settlementDay: number | null | undefined;
  if (filters.settlementDay === 'NONE') settlementDay = null;
  else if (filters.settlementDay === 'TODAY') settlementDay = resolveTodayDaySaoPaulo();
  else if (filters.settlementDay && /^\d+$/.test(filters.settlementDay)) settlementDay = Number(filters.settlementDay);

  return {
    ...(rawSearch.length > 0 && !useHash ? { nameContains: rawSearch } : {}),
    ...(useHash ? { documentHash: hashDocument(digits) } : {}),
    ...(filters.managerId === 'CUSTODY' ? { managerId: null } : filters.managerId ? { managerId: filters.managerId } : {}),
    ...(settlementDay !== undefined ? { settlementDay } : {}),
  };
}

function matchesCardStatus(card: IntegratorBillingCardDto, statusFilter?: string): boolean {
  if (!statusFilter) return true;
  if (statusFilter === 'BLOCKED') return card.isBlocked;
  if (statusFilter === 'NO_CLOSING') return card.closing === null;
  if (statusFilter === 'OPEN_DISPUTES') return (card.closing?.openDisputesCount ?? 0) > 0;
  if (statusFilter.startsWith('CLOSING_')) return card.closing?.status === statusFilter.slice(8);
  return card.operationalStatus === statusFilter;
}

export async function queryIntegratorBillingCardsTx(
  tx: TenantTransaction,
  filters: IntegratorCardFilters = {},
) {
  const period = filters.period && /^\d{4}-(0[1-9]|1[0-2])$/.test(filters.period) ? filters.period : new Date().toISOString().slice(0, 7);
  const whereFilter = buildWhereFilter(filters);
  const raw = await queryIntegratorCardsRaw(tx, period, whereFilter);
  const blockedSet = new Set(raw.blocks.map((block) => block.organizationId));
  const paidMap = new Map(raw.paidCounts.map((row) => [row.consumerAccountId, row._count._all]));
  const reportByOrg = new Map<string, (typeof raw.reports)[number]>();
  for (const report of raw.reports) {
    if (!reportByOrg.has(report.organizationId)) reportByOrg.set(report.organizationId, report);
  }
  const cards = raw.integrators
    .map((org) => buildIntegratorBillingCard(org, raw, blockedSet, paidMap, reportByOrg))
    .filter((card) => matchesCardStatus(card, filters.cardStatus));
  return { period, managers: raw.managers, cards };
}

export async function listIntegratorBillingCards(session: Session, filters: IntegratorCardFilters = {}) {
  assertAuthorized(session, 'billing:read');
  assertSupportScope(session);

  return executeTenantTransaction(session, 'billing:read', (tx) =>
    queryIntegratorBillingCardsTx(tx, filters),
  );
}
