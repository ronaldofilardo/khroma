'use client';

import { useCallback, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import type { AccountDto, AssetDto } from '@/app/painel/consumidores/dto';
import { BulkEnableAssetsModal } from './bulk-enable-assets-modal';
import { computeFirstBoletoPreview } from './bulk-enable-totals';

type ModalSnapshot = {
  readonly eligible: readonly AssetDto[];
  readonly skippedCount: number;
};

/** Botão no cabeçalho da conta para ativar todas as licenças elegíveis com dupla confirmação. */
export function BulkEnableAssetsButton({ account }: { readonly account: AccountDto }) {
  const [snapshot, setSnapshot] = useState<ModalSnapshot | null>(null);
  const closeModal = useCallback(() => setSnapshot(null), []);

  const eligibleServices = account.items.filter(
    (asset) =>
      !asset.isHardware &&
      !asset.isSystemManaged &&
      asset.status === 'DESLIGADO' &&
      asset.replacedByItemId === null &&
      asset.parentIsActive &&
      asset.productActive &&
      asset.currentPrice !== null,
  );
  const skippedCount = account.items.filter(
    (asset) => !asset.isHardware && !asset.isSystemManaged && asset.status === 'DESLIGADO',
  ).length - eligibleServices.length;

  if (eligibleServices.length === 0) return null;

  const preview = computeFirstBoletoPreview(eligibleServices, account.items);
  const buttonLabel =
    preview.comodatoHardwares.length > 0
      ? `Solicitar 1º Boleto (Licenças + Comodato) · ${eligibleServices.length}`
      : `Solicitar 1º Boleto (1ªs Licenças) · ${eligibleServices.length}`;

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="solid"
        onClick={() => setSnapshot({ eligible: eligibleServices, skippedCount })}
        className="bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] text-[var(--accent-brand-contrast)] font-medium"
      >
        {buttonLabel}
      </Button>

      {snapshot !== null && (
        <BulkEnableAssetsModal
          accountId={account.id}
          accountName={account.name}
          accountItems={account.items}
          eligible={snapshot.eligible}
          skippedCount={snapshot.skippedCount}
          onClose={closeModal}
        />
      )}
    </>
  );
}
