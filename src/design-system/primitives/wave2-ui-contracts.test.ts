import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findConfigShadows, findDuplicateTitles } from './wave-contracts.helpers';

const readSrc = (relPath: string): string =>
  fs.readFileSync(path.resolve(process.cwd(), 'src', relPath), 'utf8');

describe('contratos de UI — Onda 2 (S2)', () => {
  it('nenhuma página duplica "KHROMA CRM" no metadata.title', () => {
    const dupes = findDuplicateTitles(path.resolve(process.cwd(), 'src/app'));
    expect(dupes).toEqual([]);
  });

  it('configuracoes/ não possui sombras (Manual KHROMA --shadow-* = none)', () => {
    const shadowed = findConfigShadows(path.resolve(process.cwd(), 'src/app/painel/configuracoes'));
    expect(shadowed).toEqual([]);
  });

  it('global-error.tsx importa globals.css e oferece hover nos CTAs', () => {
    const source = readSrc('app/global-error.tsx');
    expect(source).toContain("import './globals.css'");
    expect(source).toContain('hover:');
  });

  it('saude-financeira-tabs.tsx expõe role="tablist", role="tab" e aria-selected', () => {
    const source = readSrc('app/painel/saude-financeira/components/saude-financeira-tabs.tsx');
    expect(source).toContain('role="tablist"');
    expect(source).toContain('role="tab"');
    expect(source).toContain('aria-selected=');
  });

  it('SimulatorTabs.tsx define aria-label no tablist e role="status" nos placeholders', () => {
    const source = readSrc('app/painel/simulador/components/SimulatorTabs.tsx');
    expect(source).toContain('aria-label=');
    expect(source).toContain('role="status"');
  });

  it('support-config-subtabs.tsx remove count hardcoded e usa --accent-brand-text', () => {
    const source = readSrc('app/painel/configuracoes/components/support-config-subtabs.tsx');
    expect(source).not.toContain('count: 6');
    expect(source).toContain('--accent-brand-text');
  });

  it('TableSearchInput preserva :focus-visible global', () => {
    const source = readSrc('app/painel/components/TableSearchInput.tsx');
    expect(source).not.toContain('focus:outline-none');
  });

  it('saude-financeira-pagination.tsx usa nav com aria-label, flex-wrap e hover', () => {
    const source = readSrc('app/painel/saude-financeira/components/saude-financeira-pagination.tsx');
    expect(source).toContain('<nav');
    expect(source).toContain('aria-label=');
    expect(source).toContain('flex-wrap');
    expect(source).toContain('hover:');
  });

  it('simulator-map.css não contém cores hex, box-shadow ou fonte mono literal', () => {
    const source = readSrc('app/painel/simulador/components/simulator-map.css');
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toContain('box-shadow:');
    expect(source).toContain('var(--font-mono)');
  });

  it('ModalDismissConfirm usa role="alertdialog", primitivas Button/Heading/Text e radius responsivo', () => {
    const source = readSrc('design-system/primitives/modal-dismiss-confirm.tsx');
    expect(source).toContain('role="alertdialog"');
    expect(source).toContain('Button');
    expect(source).toContain('rounded-t-xl');
  });

  it('ToastContainer remove animate-in morto, usa SVGs e suporta mobile 320px', () => {
    const source = readSrc('design-system/feedback/toast-container.tsx');
    expect(source).not.toContain('animate-in');
    expect(source).toContain('<svg');
    expect(source).toContain('left-3');
    expect(source).toContain("role={toastRecord.type === 'error' ? 'alert' : 'status'}");
  });

  it('ReportErrorButton e GuardianLinksSection possuem Label associado e aria-busy', () => {
    const report = readSrc('app/painel/components/ReportErrorButton.tsx');
    const guardian = readSrc('app/painel/auditoria/guardian-links-section.tsx');
    expect(report).toContain('<Label htmlFor=');
    expect(report).toContain('aria-busy={isPending}');
    expect(guardian).toContain('<Label htmlFor=');
  });

  it('privacidade e termos têm padding responsivo e link de retorno', () => {
    const privacy = readSrc('app/privacidade/page.tsx');
    const terms = readSrc('app/termos/page.tsx');
    expect(privacy).toContain('sm:p-');
    expect(privacy).toContain('<Link');
    expect(terms).toContain('sm:p-');
    expect(terms).toContain('<Link');
  });
});
