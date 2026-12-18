'use client';

import { Button } from '@/design-system/primitives/button';

type Props = {
  readonly managers: readonly { readonly id: string; readonly name: string }[];
  readonly currentPeriod: string;
  readonly currentSearch?: string;
  readonly currentManagerId?: string;
  readonly currentSettlementDay?: string;
  readonly currentCardStatus?: string;
};

const DAYS = Array.from({ length: 31 }, (_, idx) => idx + 1);

export function IntegratorCardsFilterBar({
  managers,
  currentPeriod,
  currentSearch,
  currentManagerId,
  currentSettlementDay,
  currentCardStatus,
}: Props) {
  return (
    <form method="GET" action="/painel/faturamento" className="flex flex-wrap items-end gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-3 text-xs">
      <input type="hidden" name="tab" value="visao-geral" />
      <div>
        <label htmlFor="cards-period" className="block font-medium text-[var(--text-secondary)]">Período</label>
        <input id="cards-period" name="period" type="month" defaultValue={currentPeriod} className="mt-1 h-8 rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 text-xs" />
      </div>
      <div>
        <label htmlFor="cards-search" className="block font-medium text-[var(--text-secondary)]">Integrador ou CNPJ (14 dígitos)</label>
        <input id="cards-search" name="search" type="text" placeholder="Nome ou CNPJ..." defaultValue={currentSearch ?? ''} className="mt-1 h-8 rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 text-xs" />
      </div>
      <div>
        <label htmlFor="cards-manager" className="block font-medium text-[var(--text-secondary)]">Gestor</label>
        <select id="cards-manager" name="managerId" defaultValue={currentManagerId ?? ''} className="mt-1 h-8 rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 text-xs">
          <option value="">Todos os gestores</option>
          <option value="CUSTODY">Sem gestor (Custódia SUPORTE)</option>
          {managers.map((mgr) => (
            <option key={mgr.id} value={mgr.id}>{mgr.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="cards-day" className="block font-medium text-[var(--text-secondary)]">Dia de acerto</label>
        <select id="cards-day" name="settlementDay" defaultValue={currentSettlementDay ?? ''} className="mt-1 h-8 rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 text-xs">
          <option value="">Todos</option>
          <option value="TODAY">Acerto hoje</option>
          <option value="NONE">Sem dia definido</option>
          {DAYS.map((day) => (
            <option key={day} value={String(day)}>Dia {day}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="cards-status" className="block font-medium text-[var(--text-secondary)]">Status</label>
        <select id="cards-status" name="cardStatus" defaultValue={currentCardStatus ?? ''} className="mt-1 h-8 rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 text-xs">
          <option value="">Todos</option>
          <option value="ACTIVE">Ativo</option>
          <option value="SUSPENDED">Suspenso</option>
          <option value="DEPARTED">Afastado</option>
          <option value="BLOCKED">Bloqueado (Inadimplência)</option>
          <option value="OPEN_DISPUTES">Com contestações abertas</option>
          <option value="NO_CLOSING">Sem fechamento no período</option>
          <option value="CLOSING_GERADO">Fechamento: Gerado</option>
          <option value="CLOSING_AGUARDANDO_PAGAMENTO">Fechamento: Aguardando pagamento</option>
          <option value="CLOSING_VENCIDO">Fechamento: Vencido</option>
          <option value="CLOSING_QUITADO">Fechamento: Quitado</option>
        </select>
      </div>
      <div className="flex items-center gap-2 pt-4">
        <Button type="submit" size="sm">Localizar</Button>
        <a href="/painel/faturamento?tab=visao-geral" className="text-xs text-[var(--text-muted)] underline">Limpar</a>
      </div>
    </form>
  );
}
