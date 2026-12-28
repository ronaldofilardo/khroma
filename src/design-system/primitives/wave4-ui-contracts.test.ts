import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const readSrc = (relPath: string): string =>
  fs.readFileSync(path.resolve(process.cwd(), 'src', relPath), 'utf8');

describe('contratos de polimento — Onda 4', () => {
  it('LocationCheckinDrawer migra para Drawer primitivo sem bg-black/50 ou "..."', () => {
    const source = readSrc('app/painel/consumidores/components/location/LocationCheckinDrawer.tsx');
    expect(source).toContain('<Drawer');
    expect(source).not.toContain('bg-black/50');
    expect(source).not.toContain("'Enviando...'");
  });

  it('modais de faturamento e consumidores têm aria-busy, travam submit pós-sucesso e usam FormFeedback', () => {
    const edit = readSrc('app/painel/consumidores/components/consumer-edit-modal.tsx');
    const act = readSrc('app/painel/faturamento/confirm-activation-modal.tsx');
    const comPay = readSrc('app/painel/faturamento/confirm-comodato-payment-modal.tsx');
    const sendAct = readSrc('app/painel/faturamento/send-activation-boleto-modal.tsx');
    const sendCom = readSrc('app/painel/faturamento/send-comodato-boleto-modal.tsx');
    expect(edit).toContain('aria-busy={pending}');
    expect(edit).toContain('pending || state.ok');
    expect(act).toContain('aria-busy={isPending}');
    expect(act).not.toContain('focus:outline-none');
    expect(comPay).toContain('aria-busy={isPending}');
    expect(sendAct).toContain('aria-busy={isPending}');
    expect(sendAct).not.toContain('focus:outline-none');
    expect(sendCom).toContain('aria-busy={isPending}');
  });

  it('componentes de status/leads/pedidos removem glifos unicode ✓, ✕, ⚠, ▲, ▼', () => {
    expect(readSrc('app/painel/distribuicao/components/RequestStockBadge.tsx')).not.toMatch(/[✓⚠✕]/);
    expect(readSrc('app/painel/leads/lead-action-forms.tsx')).not.toMatch(/[✓✕]/);
    expect(readSrc('app/painel/leads/lead-status-badge.tsx')).not.toMatch(/[✓✕]/);
    expect(readSrc('app/painel/components/manager-card.tsx')).not.toMatch(/[▲▼]/);
    expect(readSrc('app/painel/components/integrator-consumers-accordion.tsx')).not.toMatch(/[▲▼]/);
    expect(readSrc('app/painel/components/RequestCodeBadge.tsx')).not.toContain('text-[9px]');
  });

  it('RequestStockBadge e IntegratorConsumersAccordion não usam text-[10px] ou text-[9px]', () => {
    expect(readSrc('app/painel/distribuicao/components/RequestStockBadge.tsx')).not.toContain('text-[10px]');
    expect(readSrc('app/painel/components/integrator-consumers-accordion.tsx')).not.toContain('text-[10px]');
    expect(readSrc('app/painel/components/integrator-consumers-accordion.tsx')).not.toContain('text-[9px]');
  });
});
