'use client';

const ACTIVE_TAB_CLS = 'flex-1 rounded bg-[var(--accent-brand)] py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)]';
const IDLE_TAB_CLS = 'flex-1 rounded border border-[var(--border-default)] py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-45';

const MODE_DESCRIPTIONS: Readonly<Record<'REGISTER' | 'VALIDATE', string>> = {
  REGISTER: 'Primeira instalação ou nova posição: grava a latitude/longitude exata deste equipamento no sistema e no Mapa.',
  VALIDATE: 'Conferência em campo: compara o GPS atual com a localização já registrada sem alterar a coordenada original.',
};

export function LocationCheckinModeTabs({
  kind,
  canValidate,
  onChangeKind,
}: {
  readonly kind: 'REGISTER' | 'VALIDATE';
  readonly canValidate: boolean;
  readonly onChangeKind: (nextKind: 'REGISTER' | 'VALIDATE') => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onChangeKind('REGISTER')}
          className={kind === 'REGISTER' ? ACTIVE_TAB_CLS : IDLE_TAB_CLS}
        >
          Registrar localização
        </button>
        <button
          type="button"
          disabled={!canValidate}
          title={canValidate ? 'Conferir localização já registrada' : 'Registre primeiro o GPS deste equipamento antes de validar'}
          onClick={() => onChangeKind('VALIDATE')}
          className={kind === 'VALIDATE' ? ACTIVE_TAB_CLS : IDLE_TAB_CLS}
        >
          Validar localização
        </button>
      </div>
      <p className="rounded bg-[var(--surface-subtle)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]">
        {MODE_DESCRIPTIONS[kind]}
      </p>
    </div>
  );
}
