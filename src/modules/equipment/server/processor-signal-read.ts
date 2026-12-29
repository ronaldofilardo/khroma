import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import {
  resolveXeqmateAccountSignal,
  type XeqmateAccountSignalSummary,
} from '../domain/xeqmate-account-status-rules';
import type { XeqmateSignalEnvelope } from '../domain/xeqmate-envelope-types';

type RawProcessorAccountRow = {
  readonly consumer_account_id: string;
  readonly account_name: string;
  readonly organization_id: string;
  readonly integrator_name: string;
  readonly active_license_count: number;
  readonly has_open_block: boolean;
  readonly latest_event_type: string | null;
  readonly latest_pulse_at: Date | null;
  readonly latest_trigger: string | null;
  readonly has_release_since_revoke: boolean;
  readonly has_financial_ok_since_revoke: boolean;
};

type RawProcessorOutboxRow = {
  readonly id: string;
  readonly event_type: string;
  readonly status: string;
  readonly created_at: Date;
  readonly payload: unknown;
};

export type ProcessorSignalAccountDto = {
  readonly id: string;
  readonly name: string;
  readonly integratorName: string;
  readonly activeLicenseCount: number;
  readonly hasOpenBlock: boolean;
  readonly signal: XeqmateAccountSignalSummary;
};

export type ProcessorOutboxFeedEntry = {
  readonly id: string;
  readonly eventType: string;
  readonly status: string;
  readonly createdAt: string;
  readonly envelope: XeqmateSignalEnvelope | null;
};

export async function listProcessorSignalAccounts(
  session: Session,
): Promise<readonly ProcessorSignalAccountDto[]> {
  assertAuthorized(session, 'processor:signal:read');
  if (session.role !== 'PROCESSADOR') {
    throw new ForbiddenError('Painel exclusivo do perfil Processador.');
  }

  return executeTenantTransaction(session, 'processor:signal:read', async (tx) => {
    const rows = await tx.$queryRaw<RawProcessorAccountRow[]>`
      SELECT * FROM public.list_processor_signal_accounts(100)
    `;
    return rows.map((row) => ({
      id: row.consumer_account_id,
      name: row.account_name,
      integratorName: row.integrator_name,
      activeLicenseCount: Number(row.active_license_count),
      hasOpenBlock: Boolean(row.has_open_block),
      signal: resolveXeqmateAccountSignal({
        activeLicenseCount: Number(row.active_license_count),
        hasOpenBlock: Boolean(row.has_open_block),
        latestEventType: row.latest_event_type,
        latestPulseAt: row.latest_pulse_at ? row.latest_pulse_at.toISOString() : null,
        latestTrigger: row.latest_trigger,
        hasProcessorReleaseSinceLastRevoke: Boolean(row.has_release_since_revoke),
        hasFinancialOkSinceLastRevoke: Boolean(row.has_financial_ok_since_revoke),
      }),
    }));
  });
}

export async function listProcessorOutboxFeed(
  session: Session,
): Promise<readonly ProcessorOutboxFeedEntry[]> {
  assertAuthorized(session, 'processor:signal:read');
  if (session.role !== 'PROCESSADOR') {
    throw new ForbiddenError('Feed exclusivo do perfil Processador.');
  }

  return executeTenantTransaction(session, 'processor:signal:read', async (tx) => {
    const rows = await tx.$queryRaw<RawProcessorOutboxRow[]>`
      SELECT * FROM public.list_processor_outbox_signals(30)
    `;
    return rows.map((row) => ({
      id: row.id,
      eventType: row.event_type,
      status: row.status,
      createdAt: row.created_at.toISOString(),
      envelope: (row.payload as XeqmateSignalEnvelope | null) ?? null,
    }));
  });
}
