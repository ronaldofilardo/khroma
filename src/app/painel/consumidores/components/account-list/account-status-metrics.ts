import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import type { AccountDto, AssetDto } from '@/app/painel/consumidores/dto';

export type AccountBadgeTone = 'active' | 'pending' | 'accent' | 'danger' | 'muted';

export type AccountStatusBadge = {
  readonly id: string;
  readonly label: string;
  readonly tone: AccountBadgeTone;
};

const WORKFLOW_STEP_META: Readonly<
  Record<string, { readonly label: string; readonly tone: AccountBadgeTone }>
> = {
  SOLICITACAO: { label: 'Aguardando envio do boleto', tone: 'pending' },
  BOLETO_ENVIADO: { label: 'Boleto enviado · informar pagamento', tone: 'pending' },
  PAGO_INFORMADO: { label: 'Pagamento informado · aguardando confirmação', tone: 'accent' },
};

export function pluralCount(count: number, singular: string, pluralLabel: string): string {
  return count === 1 ? singular : pluralLabel;
}

function isThirdPartyAsset(asset: AssetDto): boolean {
  return asset.isThirdPartyHardware === true || isNonBillableThirdPartyHardware(asset);
}

function makeWorkflowBadge(id: string, step: string, prefix?: string): AccountStatusBadge | null {
  const meta = WORKFLOW_STEP_META[step];
  if (!meta) return null;
  const label = prefix ? `${prefix}: ${meta.label}` : meta.label;
  return { id, label, tone: meta.tone };
}

export function collectWorkflowBadges(
  account: AccountDto,
  validAssets: readonly AssetDto[],
): { readonly badges: readonly AccountStatusBadge[]; readonly hasWorkflowPending: boolean } {
  const pendingGroups = account.activationGroups.filter((group) => group.step !== 'ATIVO');
  const [firstPending] = pendingGroups;
  if (firstPending) {
    const distinctSteps = new Set(pendingGroups.map((group) => group.step));
    if (distinctSteps.size === 1) {
      const badge = makeWorkflowBadge(`workflow-${firstPending.step}`, firstPending.step);
      return { badges: badge ? [badge] : [], hasWorkflowPending: true };
    }
    const badges = pendingGroups
      .map((group) => makeWorkflowBadge(`workflow-${group.kind}`, group.step, group.label))
      .filter((badge): badge is AccountStatusBadge => badge !== null);
    return { badges, hasWorkflowPending: true };
  }
  if (account.activationStep !== null && account.activationStep !== 'ATIVO') {
    const badge = makeWorkflowBadge(`workflow-${account.activationStep}`, account.activationStep);
    return { badges: badge ? [badge] : [], hasWorkflowPending: true };
  }
  const awaitingLocation = validAssets.filter((asset) => asset.status === 'LIGADO' && asset.activationStatus === 'AGUARDANDO_LOCALIZACAO').length;
  if (awaitingLocation > 0) {
    const label = pluralCount(awaitingLocation, '1 licença aguardando localização', `${awaitingLocation} licenças aguardando localização`);
    return { badges: [{ id: 'awaiting-location', label, tone: 'pending' }], hasWorkflowPending: true };
  }
  const awaitingPayment = validAssets.filter((asset) => asset.status === 'LIGADO' && asset.activationStatus === 'AGUARDANDO_PAGAMENTO').length;
  if (awaitingPayment > 0) {
    const label = pluralCount(awaitingPayment, '1 licença aguardando pagamento', `${awaitingPayment} licenças aguardando pagamento`);
    return { badges: [{ id: 'awaiting-payment', label, tone: 'pending' }], hasWorkflowPending: true };
  }
  return { badges: [], hasWorkflowPending: false };
}

export function collectHardwareMetrics(hardwareAssets: readonly AssetDto[]) {
  let awaitingShipment = 0;
  let awaitingSerial = 0;
  let readyToActivate = 0;
  for (const asset of hardwareAssets) {
    const thirdParty = isThirdPartyAsset(asset);
    if (!thirdParty && !asset.serialNumber) {
      if (asset.openRequest) awaitingShipment += 1;
      else awaitingSerial += 1;
      continue;
    }
    const waitingActivation =
      asset.linkedServiceState !== 'ATIVO' &&
      asset.linkedServiceState !== 'AGUARDANDO_PAGAMENTO' &&
      asset.linkedServiceState !== 'AGUARDANDO_LOCALIZACAO' &&
      asset.activationStatus !== 'ATIVO';
    if (waitingActivation) readyToActivate += 1;
  }
  return { awaitingShipment, awaitingSerial, readyToActivate };
}

export function collectServiceMetrics(serviceAssets: readonly AssetDto[]) {
  let blocked = 0;
  let active = 0;
  let readyForFirstBoleto = 0;
  let disabled = 0;
  for (const asset of serviceAssets) {
    if (asset.activationStatus === 'BLOQUEADO') blocked += 1;
    else if (asset.status === 'LIGADO' && asset.activationStatus === 'ATIVO') active += 1;
    else if (!asset.isSystemManaged && asset.status === 'DESLIGADO' && asset.parentIsActive) {
      if (asset.activationStatus === 'AGUARDANDO_PAGAMENTO') readyForFirstBoleto += 1;
      else disabled += 1;
    } else if (!asset.isSystemManaged && asset.activationStatus === 'DESATIVADO') {
      disabled += 1;
    }
  }
  return { blocked, active, readyForFirstBoleto, disabled };
}
