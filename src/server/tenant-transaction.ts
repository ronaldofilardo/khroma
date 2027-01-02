import { prisma } from '@/lib/prisma';
import { assertAuthorized } from '@/server/authorize';
import type { Permission } from '@/server/permissions';
import type { Session } from '@/server/session';
import { assertAcceptancesUpToDate } from '@/server/acceptance-guard';

/**
 * Transações com contexto RLS (R-24, R-09, dados-seguranca.md §3).
 *
 * As variáveis usam `set_config(..., true)`: escopo da transação.
 * Um pooler em modo transaction troca a conexão entre transações; `SET` de
 * sessão vazaria para outro cliente e é proibido.
 *
 * Cada caminho de acesso tem um escopo declarado em docs/ste-dev.md §3.2.
 */

import type { TenantTransaction } from '@/server/db-types';

export type { TenantTransaction };

type TenantTransactionOptions = {
  readonly maxWait?: number;
  readonly timeout?: number;
};

const TRANSACTION_OPTIONS = { maxWait: 5_000, timeout: 10_000 } as const;

/** Aplica o contexto de sessão dentro da transação corrente. Idempotente por transação. */
async function applyContext(
  tx: TenantTransaction,
  context: { organizationId: string; actorId: string; scope: string },
): Promise<void> {
  if ((context.scope === 'INTEGRADOR' || context.scope === 'FUNCIONARIO') && context.organizationId !== '') {
    await tx.$executeRaw`
      WITH ctx AS MATERIALIZED (
        SELECT
          set_config('app.current_organization_id', ${context.organizationId}, true) AS org_id,
          set_config('app.current_actor_id', ${context.actorId}, true),
          set_config('app.current_scope', ${context.scope}, true),
          set_config('app.current_equipment_batch_id', '', true)
      )
      SELECT set_config(
        'app.current_manager_id',
        COALESCE(
          (SELECT manager_id::text FROM "organizations" WHERE id = NULLIF(ctx.org_id, '')::uuid),
          ''
        ),
        true
      )
      FROM ctx
    `;
    return;
  }
  await tx.$executeRaw`
    SELECT
      set_config('app.current_organization_id', ${context.organizationId}, true),
      set_config('app.current_actor_id', ${context.actorId}, true),
      set_config('app.current_scope', ${context.scope}, true),
      set_config('app.current_manager_id', '', true),
      set_config('app.current_equipment_batch_id', '', true)
  `;
}

/** Restringe leituras e escritas do scanner ao lote validado nesta transação. */
export async function setEquipmentBatchContext(
  tx: TenantTransaction,
  batchId: string,
): Promise<void> {
  await tx.$executeRaw`
    SELECT set_config('app.current_equipment_batch_id', ${batchId}, true)
  `;
}

/**
 * Transação de negócio: RBAC na borda e RLS no banco, na mesma transação.
 * Desacoplar os dois níveis é proibido.
 */
export async function executeTenantTransaction<T>(
  session: Session,
  permission: Permission,
  callback: (tx: TenantTransaction, session: Session) => Promise<T>,
  options?: TenantTransactionOptions,
): Promise<T> {
  assertAuthorized(session, permission);

  const txOptions = {
    maxWait: options?.maxWait ?? TRANSACTION_OPTIONS.maxWait,
    timeout: options?.timeout ?? TRANSACTION_OPTIONS.timeout,
  };

  return prisma.$transaction(async (tx) => {
    await applyContext(tx, {
      organizationId: session.organizationId,
      actorId: session.userId,
      scope: session.scope,
    });
    await assertAcceptancesUpToDate(tx, session, permission);
    return callback(tx, session);
  }, txOptions);
}

/**
 * Transação de autenticação: usada por login, logout e validação de sessão.
 * Não há ator autenticado ainda, então não há permissão a checar.
 * O escopo AUTH só alcança `users` (leitura), `sessions` e `login_attempts`.
 * Proibido ler entidade de negócio neste escopo.
 */
export async function executeAuthTransaction<T>(
  callback: (tx: TenantTransaction) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await applyContext(tx, { organizationId: '', actorId: '', scope: 'AUTH' });
    return callback(tx);
  }, TRANSACTION_OPTIONS);
}

/**
 * Transação administrativa da operadora: apenas rotinas internas do SUPORTE
 * que não têm sessão de usuário, como o seed inicial. Proibido em request handler.
 */
export async function executeOperatorTransaction<T>(
  callback: (tx: TenantTransaction) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await applyContext(tx, { organizationId: '', actorId: '', scope: 'SUPORTE' });
    return callback(tx);
  }, TRANSACTION_OPTIONS);
}

/**
 * Transação de sistema: webhook Asaas e rotinas preguiçosas (bloqueio e
 * liberação de acesso) sem sessão de usuário — o ator é o SISTEMA.
 * Alcança as tabelas de negócio pelas políticas `*_system_all` (R-24,
 * docs/ste-dev.md §3.2, caminho 6). Proibido em interação com usuário.
 */
export async function executeSystemTransaction<T>(
  callback: (tx: TenantTransaction) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await applyContext(tx, { organizationId: '', actorId: '', scope: 'SYSTEM' });
    return callback(tx);
  }, TRANSACTION_OPTIONS);
}

