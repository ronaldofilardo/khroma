import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import { resolveXeqmateAccountSignal } from '../domain/xeqmate-account-status-rules';
import type { XeqmateSignalEnvelope } from '../domain/xeqmate-envelope-types';
import type {
  ProcessorAccountAssetDto,
  ProcessorOutboxFeedEntry,
  ProcessorSignalAccountDto,
} from '../domain/processor-signal-types';

export type { ProcessorAccountAssetDto, ProcessorOutboxFeedEntry, ProcessorSignalAccountDto };

type RawAccountRow = {
  readonly consumer_account_id: string;
  readonly account_name: string;
  readonly integrator_name: string;
  readonly active_license_count: number;
  readonly has_open_block: boolean;
  readonly latest_event_type: string | null;
  readonly latest_pulse_at: Date | null;
  readonly latest_trigger: string | null;
  readonly has_release_since_revoke: boolean;
  readonly has_financial_ok_since_revoke: boolean;
};

type RawItemRow = {
  readonly consumer_account_id: string;
  readonly contract_item_id: string;
  readonly serial_number: string | null;
  readonly product_code: string;
  readonly product_name: string;
  readonly is_hardware: boolean;
  readonly is_third_party_hardware: boolean;
  readonly activation_status: string;
  readonly has_gps_anchor: boolean;
  readonly needs_signal_release: boolean;
};

type RawOutboxRow = {
  readonly id: string;
  readonly event_type: string;
  readonly status: string;
  readonly created_at: Date;
  readonly payload: unknown;
};

function groupAssets(rows: readonly RawItemRow[]): Map<string, ProcessorAccountAssetDto[]> {
  const grouped = new Map<string, ProcessorAccountAssetDto[]>();
  for (const row of rows) {
    const list = grouped.get(row.consumer_account_id) ?? [];
    list.push({
      id: row.contract_item_id, serialNumber: row.serial_number, productCode: row.product_code,
      productName: row.product_name, isHardware: Boolean(row.is_hardware),
      isThirdPartyHardware: Boolean(row.is_third_party_hardware), activationStatus: row.activation_status,
      hasGpsAnchor: Boolean(row.has_gps_anchor), needsSignalRelease: Boolean(row.needs_signal_release),
    });
    grouped.set(row.consumer_account_id, list);
  }
  return grouped;
}

export async function listProcessorSignalAccounts(session: Session): Promise<readonly ProcessorSignalAccountDto[]> {
  assertAuthorized(session, 'processor:signal:read');
  if (session.role !== 'PROCESSADOR') throw new ForbiddenError('Painel exclusivo do perfil Processador.');

  return executeTenantTransaction(session, 'processor:signal:read', async (tx) => {
    const rows = await tx.$queryRaw<RawAccountRow[]>`SELECT * FROM public.list_processor_signal_accounts(100)`;
    if (rows.length === 0) return [];
    const accountIds = rows.map((row) => row.consumer_account_id);
    const assetRows = await tx.$queryRaw<RawItemRow[]>`SELECT * FROM public.list_processor_account_items_overview(${accountIds}::uuid[])`;
    const assetsByAccount = groupAssets(assetRows);

    return rows.map((row) => {
      const assets = assetsByAccount.get(row.consumer_account_id) ?? [];
      return {
        id: row.consumer_account_id, name: row.account_name, integratorName: row.integrator_name,
        activeLicenseCount: Number(row.active_license_count), hasOpenBlock: Boolean(row.has_open_block),
        pendingNewItemsCount: assets.filter((asset) => asset.needsSignalRelease).length,
        assets,
        signal: resolveXeqmateAccountSignal({
          activeLicenseCount: Number(row.active_license_count), hasOpenBlock: Boolean(row.has_open_block),
          latestEventType: row.latest_event_type, latestPulseAt: row.latest_pulse_at ? row.latest_pulse_at.toISOString() : null,
          latestTrigger: row.latest_trigger, hasProcessorReleaseSinceLastRevoke: Boolean(row.has_release_since_revoke),
          hasFinancialOkSinceLastRevoke: Boolean(row.has_financial_ok_since_revoke),
        }),
      };
    });
  });
}

export async function listProcessorOutboxFeed(session: Session): Promise<readonly ProcessorOutboxFeedEntry[]> {
  assertAuthorized(session, 'processor:signal:read');
  if (session.role !== 'PROCESSADOR') throw new ForbiddenError('Feed exclusivo do perfil Processador.');

  return executeTenantTransaction(session, 'processor:signal:read', async (tx) => {
    const rows = await tx.$queryRaw<RawOutboxRow[]>`SELECT * FROM public.list_processor_outbox_signals(30)`;
    return rows.map((row) => ({
      id: row.id, eventType: row.event_type, status: row.status, createdAt: row.created_at.toISOString(),
      envelope: (row.payload as XeqmateSignalEnvelope | null) ?? null,
    }));
  });
}
