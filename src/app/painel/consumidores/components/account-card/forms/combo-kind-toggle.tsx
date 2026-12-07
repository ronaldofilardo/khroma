'use client';

import type { ComboEquipmentDraft } from './ComboEquipmentDraft';

/** Toggle Khroma/terceiro, selo de homologação e ação de remover do membro. */
export function ComboKindToggle({
  id,
  kind,
  removable,
  disabled,
  onChange,
  onRemove,
}: {
  readonly id: string;
  readonly kind: ComboEquipmentDraft['kind'];
  readonly removable: boolean;
  readonly disabled: boolean;
  readonly onChange: (value: ComboEquipmentDraft) => void;
  readonly onRemove: () => void;
}) {
  const isKhroma = kind === 'catalog' || kind === 'catalogRequest';

  return (
    <div className="flex items-center justify-between gap-3">
      <label
        htmlFor={`${id}-is-khroma`}
        className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--text-primary)]"
      >
        <input
          id={`${id}-is-khroma`}
          type="checkbox"
          checked={isKhroma}
          disabled={disabled}
          className="accent-[var(--color-primary)]"
          onChange={(event) =>
            onChange(
              event.target.checked
                ? {
                    kind: 'catalog',
                    productId: '',
                    description: '',
                    serialNumber: '',
                  }
                : {
                    kind: 'thirdParty',
                    name: '',
                    manufacturer: '',
                    serialNumber: '',
                    installationLocation: '',
                    description: '',
                  },
            )
          }
        />
        É equipamento Khroma
      </label>
      {kind === 'thirdParty' && (
        <span className="rounded border border-amber-500/30 px-2 py-1 text-[10px] font-semibold text-amber-300">
          Não Khroma · homologação
        </span>
      )}
      {removable && (
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          className="text-xs font-medium text-rose-400 hover:text-rose-300 disabled:opacity-50"
        >
          Remover
        </button>
      )}
    </div>
  );
}
