'use client';

import type { PartnerOption } from './partner-option';
import { Label } from '@/design-system/typography/label';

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
        <Label htmlFor="ddd" size="xs" weight="semibold">
          DDD (2 dígitos)
        </Label>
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
        <Label htmlFor="regionName" size="xs" weight="semibold">
          Nome da Região
        </Label>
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
        <Label htmlFor="responsibleType" size="xs" weight="semibold">
          Tipo de Responsável
        </Label>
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
        <Label htmlFor="responsibleOrgId" size="xs" weight="semibold">
          Organização Parceira
        </Label>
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
        <Label htmlFor="active" size="xs">
          Rota ativa (recebe leads automaticamente)
        </Label>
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
