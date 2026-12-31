import type { TenantTransaction } from '@/server/tenant-transaction';
import { classifyClosingOverdueBracket, type ClosingOverdueBracket } from '../domain/notification-deadline-rules';
import { emitNotificationInTx } from './notification-emitter';
import { syncGestorLocationSlaAlerts } from './deadline-sync-gestor-sla';

const DEFAULT_PENDING_LOCATION_SLA_HOURS = 48;
const OPEN_CLOSING_STATUSES = ['GERADO', 'AGUARDANDO_RESOLUCAO', 'AGUARDANDO_PAGAMENTO', 'VENCIDO'] as const;
const BRACKET_LABELS: Record<ClosingOverdueBracket, string> = {
  ATRASO_1_30: '1 a 30 dias', ATRASO_31_60: '31 a 60 dias', ATRASO_60_MAIS: 'mais de 60 dias',
};

type ClosingRow = {
  readonly id: string; readonly organizationId: string; readonly period: string;
  readonly cutoffDate: Date | null; readonly dueDate: Date | null;
};

async function syncOverdueClosings(
  tx: TenantTransaction, gestorOrgId: string, reports: readonly ClosingRow[],
  orgNames: ReadonlyMap<string, string>, now: Date,
): Promise<number> {
  let count = 0;
  for (const report of reports) {
    const deadline = report.cutoffDate ?? report.dueDate;
    if (!deadline || deadline >= now) continue;
    const bracket = classifyClosingOverdueBracket(deadline, now);
    if (!bracket) continue;
    const name = orgNames.get(report.organizationId) ?? 'Integrador';
    await emitNotificationInTx(tx, {
      targetOrganizationId: gestorOrgId, type: 'INTEGRATOR_OVERDUE_BRACKET',
      title: `Fechamento ${report.period} — ${name} (${BRACKET_LABELS[bracket]})`,
      body: `${name} está em atraso no fechamento mensal (${BRACKET_LABELS[bracket]}).`,
      href: `/painel/gestores/integrador/${report.organizationId}?aba=financeiro-b2b`,
      entityType: 'ClosingReport', entityId: report.id,
      dedupeKey: `gestor:overdue:${report.id}:${bracket}`, actorId: null,
    });
    count += 1;
  }
  return count;
}

/** Emite avisos ao gestor (fechamentos atrasados e SLA de localização agrupado por integrador, sem valores). */
export async function syncGestorDeadlinesInTx(tx: TenantTransaction, gestorOrgId: string, now: Date): Promise<number> {
  const managedOrgs = await tx.organization.findMany({
    where: { managerId: gestorOrgId, deletedAt: null }, select: { id: true, name: true },
  });
  if (managedOrgs.length === 0) return 0;

  const orgIds = managedOrgs.map((org) => org.id);
  const orgNames = new Map(managedOrgs.map((org) => [org.id, org.name]));
  const [reports, policy, pendingItems] = await Promise.all([
    tx.closingReport.findMany({
      where: { organizationId: { in: orgIds }, status: { in: [...OPEN_CLOSING_STATUSES] } },
      select: { id: true, organizationId: true, period: true, cutoffDate: true, dueDate: true }, take: 200,
    }),
    tx.geolocationPolicyConfig.findFirst({ select: { pendingLocationSlaHours: true } }),
    tx.contractItem.findMany({
      where: { organizationId: { in: orgIds }, activationStatus: 'AGUARDANDO_LOCALIZACAO', deletedAt: null, paymentConfirmedAt: { not: null } },
      select: { organizationId: true, paymentConfirmedAt: true }, take: 200,
    }),
  ]);

  const slaHours = policy?.pendingLocationSlaHours ?? DEFAULT_PENDING_LOCATION_SLA_HOURS;
  const closingCount = await syncOverdueClosings(tx, gestorOrgId, reports, orgNames, now);
  const slaCount = await syncGestorLocationSlaAlerts(tx, gestorOrgId, pendingItems, orgNames, slaHours, now);
  return closingCount + slaCount;
}
