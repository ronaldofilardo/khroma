'use client';

import type {
  StockDetailKitInfoDto,
  StockDetailKitMemberDto,
} from '@/modules/equipment/server/stock-tracking-detail-types';

type Props = {
  readonly kitInfo: StockDetailKitInfoDto;
  readonly onSelectSerial?: (serialNumber: string) => void;
};

function KitMemberButton({
  member,
  onSelectSerial,
}: {
  readonly member: StockDetailKitMemberDto;
  readonly onSelectSerial?: (serialNumber: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelectSerial?.(member.serialNumber)}
      className="flex w-full items-center justify-between rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1.5 text-left text-xs hover:bg-[var(--color-surface-subtle)] transition-colors"
    >
      <span>
        <strong className="font-mono text-[var(--color-text-primary)]">{member.serialNumber}</strong>
        <span className="ml-2 text-[11px] text-[var(--color-text-secondary)]">{member.productLabel}</span>
      </span>
      <span className="text-[10px] font-semibold text-[var(--status-info-text)]">{member.status}</span>
    </button>
  );
}

export function StockSerialKitSection({ kitInfo, onSelectSerial }: Props) {
  if (kitInfo.kitRole === 'STANDALONE') return null;

  return (
    <section className="space-y-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3">
      <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
        {kitInfo.kitRole === 'KIT_PARENT'
          ? `Composição do Kit (${kitInfo.components.length} componentes)`
          : 'Vínculo de Kit (Pai & Irmãos)'}
      </h3>
      {kitInfo.parent && (
        <div className="space-y-1">
          <p className="text-[11px] font-semibold text-[var(--color-text-muted)]">Equipamento Principal (Kit Pai)</p>
          <KitMemberButton member={kitInfo.parent} onSelectSerial={onSelectSerial} />
        </div>
      )}
      {kitInfo.siblings.length > 0 && (
        <div className="space-y-1 pt-1">
          <p className="text-[11px] font-semibold text-[var(--color-text-muted)]">
            Outros Componentes do Mesmo Kit ({kitInfo.siblings.length})
          </p>
          <div className="space-y-1">
            {kitInfo.siblings.map((sibling) => (
              <KitMemberButton key={sibling.serialNumber} member={sibling} onSelectSerial={onSelectSerial} />
            ))}
          </div>
        </div>
      )}
      {kitInfo.components.length > 0 && (
        <div className="space-y-1">
          {kitInfo.components.map((component) => (
            <KitMemberButton key={component.serialNumber} member={component} onSelectSerial={onSelectSerial} />
          ))}
        </div>
      )}
    </section>
  );
}
