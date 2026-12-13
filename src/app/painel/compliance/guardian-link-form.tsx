'use client';

export function GuardianLinkForm({
  guardianAction,
  isGuardianPending,
}: {
  readonly guardianAction: (payload: FormData) => void;
  readonly isGuardianPending: boolean;
}) {
  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      <h3 className="font-bold text-sm text-[var(--color-text-primary)]">
        Vincular Menor a Responsável
      </h3>
      <form action={guardianAction} className="mt-3 flex flex-col gap-3">
        <div>
          <label htmlFor="minorFullName" className="block text-xs font-semibold text-[var(--color-text-primary)]">
            Nome Completo do Menor
          </label>
          <input
            id="minorFullName"
            type="text"
            name="minorFullName"
            required
            className="mt-1 w-full rounded border border-[var(--border-default)] px-2 py-1.5 text-xs"
          />
        </div>
        <div>
          <label htmlFor="minorDocument" className="block text-xs font-semibold text-[var(--color-text-primary)]">
            Documento do Menor (CPF/RG)
          </label>
          <input
            id="minorDocument"
            type="text"
            name="minorDocument"
            placeholder="Criptografado em repouso"
            className="mt-1 w-full rounded border border-[var(--border-default)] px-2 py-1.5 text-xs"
          />
        </div>
        <div>
          <label htmlFor="guardianFullName" className="block text-xs font-semibold text-[var(--color-text-primary)]">
            Nome do Responsável Legal
          </label>
          <input
            id="guardianFullName"
            type="text"
            name="guardianFullName"
            required
            className="mt-1 w-full rounded border border-[var(--border-default)] px-2 py-1.5 text-xs"
          />
        </div>
        <div>
          <label htmlFor="guardianDocument" className="block text-xs font-semibold text-[var(--color-text-primary)]">
            Documento do Responsável
          </label>
          <input
            id="guardianDocument"
            type="text"
            name="guardianDocument"
            placeholder="Criptografado em repouso"
            className="mt-1 w-full rounded border border-[var(--border-default)] px-2 py-1.5 text-xs"
          />
        </div>
        <div>
          <label htmlFor="relation" className="block text-xs font-semibold text-[var(--color-text-primary)]">
            Relação / Vínculo
          </label>
          <select id="relation" name="relation" className="mt-1 w-full rounded border border-[var(--border-default)] px-2 py-1.5 text-xs">
            <option value="PAI">Pai</option>
            <option value="MAE">Mãe</option>
            <option value="TUTOR_LEGAL">Tutor Legal / Guardião</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="verified"
            name="verified"
            className="h-4 w-4 rounded border-[var(--border-default)]"
          />
          <label htmlFor="verified" className="text-xs text-[var(--color-text-primary)] font-medium">
            Documentação verificada
          </label>
        </div>
        <button
          type="submit"
          disabled={isGuardianPending}
          className="mt-2 rounded bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:opacity-90 disabled:opacity-50"
        >
          {isGuardianPending ? 'Salvando...' : 'Registrar Vínculo'}
        </button>
      </form>
    </div>
  );
}
