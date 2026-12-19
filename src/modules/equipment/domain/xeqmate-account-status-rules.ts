export type XeqmateAccountSignalStatus =
  | 'ATIVO'
  | 'AGUARDANDO_SINAL'
  | 'BLOQUEADO'
  | 'INATIVO';

export type XeqmateAccountSignalSummary = {
  readonly status: XeqmateAccountSignalStatus;
  readonly lastPulseAt: string | null;
  readonly lastTrigger: string | null;
};

export type ResolveAccountSignalInput = {
  readonly activeLicenseCount: number;
  readonly hasOpenBlock: boolean;
  readonly latestEventType: string | null;
  readonly latestPulseAt: string | null;
  readonly latestTrigger: string | null;
};

export function resolveXeqmateAccountSignal(
  input: ResolveAccountSignalInput,
): XeqmateAccountSignalSummary {
  const meta = {
    lastPulseAt: input.latestPulseAt,
    lastTrigger: input.latestTrigger,
  };

  if (input.hasOpenBlock || input.latestEventType === 'LICENSE_REVOKED') {
    return { status: 'BLOQUEADO', ...meta };
  }
  if (input.activeLicenseCount === 0) {
    return { status: 'INATIVO', ...meta };
  }
  if (input.latestEventType === 'LICENSE_GRANTED') {
    return { status: 'ATIVO', ...meta };
  }
  return { status: 'AGUARDANDO_SINAL', ...meta };
}
