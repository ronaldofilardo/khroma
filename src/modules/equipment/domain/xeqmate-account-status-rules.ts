export type XeqmateAccountSignalStatus =
  | 'ATIVO'
  | 'AGUARDANDO_SINAL'
  | 'BLOQUEADO'
  | 'INATIVO';

export type XeqmateAccountSignalSummary = {
  readonly status: XeqmateAccountSignalStatus;
  readonly lastPulseAt: string | null;
  readonly lastTrigger: string | null;
  readonly readyToRelease?: boolean;
};

export const SIGNAL_RELEASE_TRIGGERS: ReadonlySet<string> = new Set([
  'PROCESSOR_SIMULATED_RELEASE',
  'SUPPORT_SIMULATED_RELEASE',
]);

export const FINANCIAL_OK_TRIGGERS: ReadonlySet<string> = new Set([
  'LICENSE_ACTIVATED',
  'COMODATO_PAID',
  'CLOSING_SETTLED',
  'CLOSING_PARTIAL_SETTLED',
  'ACCESS_RELEASED',
]);

export const ITEM_ONLY_REVOKE_TRIGGERS: ReadonlySet<string> = new Set([
  'MANUALLY_DISABLED',
  'SERVICE_REVOKED',
]);

type ResolveAccountSignalInput = {
  readonly activeLicenseCount: number;
  readonly hasOpenBlock: boolean;
  readonly latestEventType: string | null;
  readonly latestPulseAt: string | null;
  readonly latestTrigger: string | null;
  readonly hasProcessorReleaseSinceLastRevoke?: boolean;
  readonly hasFinancialOkSinceLastRevoke?: boolean;
};

export function resolveXeqmateAccountSignal(
  input: ResolveAccountSignalInput,
): XeqmateAccountSignalSummary {
  const meta = { lastPulseAt: input.latestPulseAt, lastTrigger: input.latestTrigger };
  const isAccountRevoke = input.latestEventType === 'LICENSE_REVOKED'
    && !ITEM_ONLY_REVOKE_TRIGGERS.has(input.latestTrigger ?? '');
  if (input.hasOpenBlock || isAccountRevoke) {
    return { status: 'BLOQUEADO', ...meta, readyToRelease: false };
  }
  if (input.activeLicenseCount === 0) {
    return { status: 'INATIVO', ...meta, readyToRelease: false };
  }
  const latestIsRelease = input.latestEventType === 'LICENSE_GRANTED'
    && SIGNAL_RELEASE_TRIGGERS.has(input.latestTrigger ?? '');
  if (input.hasProcessorReleaseSinceLastRevoke ?? latestIsRelease) {
    return { status: 'ATIVO', ...meta, readyToRelease: false };
  }
  const latestIsFinancialOk = input.latestEventType === 'LICENSE_GRANTED'
    && FINANCIAL_OK_TRIGGERS.has(input.latestTrigger ?? '');
  return {
    status: 'AGUARDANDO_SINAL',
    ...meta,
    readyToRelease: input.hasFinancialOkSinceLastRevoke ?? latestIsFinancialOk,
  };
}
