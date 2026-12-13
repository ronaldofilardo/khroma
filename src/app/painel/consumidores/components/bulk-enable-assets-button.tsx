'use client';

import { useCallback, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import type { AccountDto, AssetDto } from '@/app/painel/consumidores/dto';
import { selectBulkEnableCandidates } from '@/modules/contracts/domain/bulk-enable-rules';
import { BulkEnableAssetsModal } from './bulk-enable-assets-modal';

type ModalSnapshot = {
  readonly eligible: readonly AssetDto[];
  readonly skippedCount: number;
};

/** Botão no cabeçalho da conta para ativar todas as licenças elegíveis com dupla confirmação. */
export function BulkEnableAssetsButton({ account }: { readonly account: AccountDto }) {
  const [snapshot, setSnapshot] = useState<ModalSnapshot | null>(null);
  const closeModal = useCallback(() => setSnapshot(null), []);

  const candidates = account.items.map((asset) => ({
    ...asset,
    hasCurrentPrice: asset.currentPrice !== null,
  }));
  const current = selectBulkEnableCandidates(candidates);

  if (current.eligible.length === 0) return null;

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="solid"
        onClick={() =>
          setSnapshot({ eligible: current.eligible, skippedCount: current.skippedCount })
        }
        className="bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] text-[var(--accent-brand-contrast)] font-medium"
      >
        ✓ Ativar Todas ({current.eligible.length})
      </Button>

      {snapshot !== null && (
        <BulkEnableAssetsModal
          accountId={account.id}
          accountName={account.name}
          eligible={snapshot.eligible}
          skippedCount={snapshot.skippedCount}
          onClose={closeModal}
        />
      )}
    </>
  );
}
