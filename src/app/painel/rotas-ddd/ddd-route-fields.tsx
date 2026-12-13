'use client';

import type { PartnerOption } from './partner-option';

export function DddRouteFields({
  partners,
  isPending,
}: {
  readonly partners: readonly PartnerOption[];
  readonly isPending: boolean;
}) {
  return (
    <>
      <div>
        <label htmlFor="ddd" className="block text-xs font-semibold text-[var(--color-text-primary)]">
          DDD (2 dígitos)
        </label>
        <input
          id="ddd"
          type="text"
          name="ddd"
          maxLength={2}
          required
          placeholder="ex: 11"
          className="mt-1 w-full rounded border border-[var(--border-default)] px-3 py-1.5 text-sm font-mono"
        />
      </div>

      <div>
        <label htmlFor="regionName" className="block text-xs font-semibold text-[var(--color-text-primary)]">
          Nome da Região
        </label>
        <input
          id="regionName"
          type="text"
          name="regionName"
          required
          placeholder="ex: Grande São Paulo"
          className="mt-1 w-full rounded border border-[var(--border-default)] px-3 py-1.5 text-sm"
        />
      </div>

      <div>
        <label htmlFor="responsibleType" className="block text-xs font-semibold text-[var(--color-text-primary)]">
          Tipo de Responsável
        </label>
        <select
          id="responsibleType"
          name="responsibleType"
          className="mt-1 w-full rounded border border-[var(--border-default)] px-3 py-1.5 text-sm"
        >
          <option value="GESTOR">GESTOR (Regional)</option>
          <option value="DISTRIBUIDOR">DISTRIBUIDOR</option>
          <option value="INTEGRADOR">INTEGRADOR</option>
        </select>
      </div>

      <div>
        <label htmlFor="responsibleOrgId" className="block text-xs font-semibold text-[var(--color-text-primary)]">
          Organização Parceira
        </label>
        <select
          id="responsibleOrgId"
          name="responsibleOrgId"
          required
          className="mt-1 w-full rounded border border-[var(--border-default)] px-3 py-1.5 text-sm"
        >
          <option value="" disabled>Selecione o parceiro...</option>
          {partners.map((partner) => (
            <option key={partner.id} value={partner.id}>{partner.name}</option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="active"
          name="active"
          defaultChecked
          className="h-4 w-4 rounded border-[var(--border-default)]"
        />
        <label htmlFor="active" className="text-xs text-[var(--color-text-primary)] font-medium">
          Rota ativa (recebe leads automaticamente)
        </label>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="mt-2 rounded bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-brand-contrast)] hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? 'Salvando...' : 'Salvar Rota'}
      </button>
    </>
  );
}
