import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import type { XeqmateAccountSignalSummary } from '../domain/xeqmate-account-status-rules';
import { loadXeqmateSignalsByAccounts } from './xeqmate-account-signal-read';

export type SimulatorTargetAccountDto = {
  readonly id: string;
  readonly name: string;
  readonly integratorName: string;
  readonly activeLicenseCount: number;
  readonly signal: XeqmateAccountSignalSummary;
};

export async function listSimulatorTargetAccounts(
  session: Session,
): Promise<readonly SimulatorTargetAccountDto[]> {
  assertAuthorized(session, 'equipment:signal:simulate');
  if (session.scope !== 'SUPORTE') {
    throw new ForbiddenError('Controle de sinal exclusivo do SUPORTE.');
  }

  return executeTenantTransaction(session, 'equipment:signal:simulate', async (tx) => {
    const accounts = await tx.consumerAccount.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
      take: 50,
      select: {
        id: true,
        name: true,
        organizationId: true,
        items: {
          where: { deletedAt: null, status: 'LIGADO', activationStatus: 'ATIVO' },
          select: { id: true },
        },
      },
    });
    if (accounts.length === 0) return [];

    const orgIds = [...new Set(accounts.map((acc) => acc.organizationId))];
    const [orgs, signalMap] = await Promise.all([
      tx.organization.findMany({
        where: { id: { in: orgIds } },
        select: { id: true, name: true },
      }),
      loadXeqmateSignalsByAccounts(
        tx,
        accounts.map((acc) => ({
          id: acc.id,
          organizationId: acc.organizationId,
          activeLicenseCount: acc.items.length,
        })),
      ),
    ]);

    const orgNameMap = new Map(orgs.map((org) => [org.id, org.name]));
    return accounts.map((acc) => ({
      id: acc.id,
      name: acc.name,
      integratorName: orgNameMap.get(acc.organizationId) ?? 'Integrador',
      activeLicenseCount: acc.items.length,
      signal: signalMap.get(acc.id) ?? {
        status: acc.items.length > 0 ? 'AGUARDANDO_SINAL' : 'INATIVO',
        lastPulseAt: null,
        lastTrigger: null,
      },
    }));
  });
}
