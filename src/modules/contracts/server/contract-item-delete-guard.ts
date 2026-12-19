import { ConflictError } from '@/server/errors';

const NON_REMOVABLE_ACTIVATION_STATUSES = new Set([
  'AGUARDANDO_PAGAMENTO',
  'AGUARDANDO_LOCALIZACAO',
  'ATIVO',
]);

export function assertAssetRemovable(asset: {
  readonly activationStatus?: string | null;
  readonly childServices: ReadonlyArray<{ readonly activationStatus?: string | null }>;
}): void {
  const isBlocked = (value: string | null | undefined) =>
    Boolean(value && NON_REMOVABLE_ACTIVATION_STATUSES.has(value));
  if (isBlocked(asset.activationStatus) || asset.childServices.some((child) => isBlocked(child.activationStatus))) {
    throw new ConflictError(
      'Não é possível remover um ativo com licença ativa, aguardando pagamento ou aguardando localização.',
    );
  }
}
