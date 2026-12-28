import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const readSrc = (relPath: string): string =>
  fs.readFileSync(path.resolve(process.cwd(), 'src', relPath), 'utf8');

describe('contratos de primitivas e consolidação — Onda 3 (S3)', () => {
  it('Drawer primitivo existe, usa --surface-scrim, --surface-overlay, h-dvh e clique no backdrop', () => {
    const source = readSrc('design-system/primitives/drawer.tsx');
    expect(source).toContain('var(--surface-scrim)');
    expect(source).toContain('var(--surface-overlay)');
    expect(source).toContain('h-dvh');
    expect(source).toContain('useModalA11y');
    expect(source).toContain('event.target === event.currentTarget');
  });

  it('drawers de distribuição, equipamentos e faturamento migram para Drawer primitivo', () => {
    const distributor = readSrc('app/painel/distribuicao/components/DistributorReceiptDrawer.tsx');
    const serial = readSrc('app/painel/distribuicao/stock-components/StockSerialDrawer.tsx');
    const integrator = readSrc('app/painel/equipamentos/components/IntegratorReceiptDrawer.tsx');
    const status = readSrc('app/painel/faturamento/equipment-status-drawer.tsx');
    expect(distributor).toContain('<Drawer');
    expect(serial).toContain('<Drawer');
    expect(integrator).toContain('<Drawer');
    expect(status).toContain('<Drawer');
    expect(status).toContain("status: 'error'");
  });

  it('PrebuildPurchaseOrderModal migra para Modal primitivo e elimina text-white', () => {
    const source = readSrc('app/painel/distribuicao/demand-components/PrebuildPurchaseOrderModal.tsx');
    expect(source).toContain('<Modal');
    expect(source).not.toContain('bg-black/50');
    expect(source).not.toContain('text-white');
  });

  it('academy.css referencia tokens.css sem valores OKLCH duplicados divergentes', () => {
    const source = readSrc('app/academy/academy.css');
    expect(source).toContain('var(--surface-canvas)');
    expect(source).toContain('var(--surface-card)');
    expect(source).toContain('var(--accent-brand)');
    expect(source).toContain('var(--text-muted)');
  });

  it('academy-shell usa inert, Escape e pointer-fine:lg:', () => {
    const source = readSrc('app/academy/components/academy-shell.tsx');
    expect(source).toContain('inert=');
    expect(source).toContain("event.key === 'Escape'");
    expect(source).toContain('pointer-fine:lg:');
  });

  it('page-hero remove gradiente fora de capa/login', () => {
    const source = readSrc('app/academy/components/page-hero.tsx');
    expect(source).not.toContain('linear-gradient');
  });

  it('skeletons principais declaram aria-busy="true"', () => {
    expect(readSrc('app/painel/components/list-page-skeleton.tsx')).toContain('aria-busy="true"');
    expect(readSrc('app/painel/loading.tsx')).toContain('aria-busy="true"');
    expect(readSrc('app/painel/equipamentos/components/equipamentos-skeleton.tsx')).toContain('aria-busy="true"');
    expect(readSrc('app/painel/faturamento/components/faturamento-skeleton.tsx')).toContain('aria-busy="true"');
  });

  it('Badge neutral usa superfície neutra e Heading aplica break-words e text-balance', () => {
    const badge = readSrc('design-system/primitives/badge.tsx');
    const heading = readSrc('design-system/typography/heading.tsx');
    expect(badge).toContain('bg-[var(--surface-subtle)]');
    expect(badge).not.toContain('text-[10px]');
    expect(heading).toContain('text-balance');
    expect(heading).toContain('break-words');
  });

  it('LoginForm usa INPUT_CLASS compartilhado e aria-busy; entrar/page inclui ThemeToggle', () => {
    const form = readSrc('app/entrar/login-form.tsx');
    const page = readSrc('app/entrar/page.tsx');
    expect(form).toContain('INPUT_CLASS');
    expect(form).toContain('aria-busy={pending}');
    expect(page).toContain('ThemeToggle');
  });

  it('PanelFlowchartModal remove "Fechar ✕" e z-[60] abaixo de toasts', () => {
    const source = readSrc('app/painel/components/flow-guide/panel-flowchart-modal.tsx');
    expect(source).not.toContain('Fechar ✕');
    expect(source).not.toContain('z-[60]');
  });
});
