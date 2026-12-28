import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const readSrc = (relPath: string): string =>
  fs.readFileSync(path.resolve(process.cwd(), 'src', relPath), 'utf8');

describe('contratos críticos de UI — Onda 1 (S1)', () => {
  it('ScannerCameraFeed evita --text-inverse em fundo escuro e remove glow índigo', () => {
    const source = readSrc('app/painel/distribuicao/scanner/components/ScannerCameraFeed.tsx');
    expect(source).not.toContain('text-[var(--text-inverse)]');
    expect(source).not.toContain('shadow-[0_0_20px_rgba(99,102,241,0.3)]');
    expect(source).not.toContain('animate-pulse');
    expect(source).not.toContain('shadow-inner');
  });

  it('PasswordField permite foco por teclado, usa INPUT_CLASS e oculta SVGs decorativos', () => {
    const source = readSrc('design-system/primitives/password-field.tsx');
    expect(source).not.toContain('tabIndex={-1}');
    expect(source).not.toContain('focus:outline-none');
    expect(source).toContain('INPUT_CLASS');
    expect(source).toContain('aria-hidden="true"');
  });

  it('Button define type="button" padrão, variante danger e estado active', () => {
    const source = readSrc('design-system/primitives/button.tsx');
    expect(source).toContain("type = 'button'");
    expect(source).toContain('danger:');
    expect(source).toContain('active:');
  });

  it('Modal usa superfície --surface-overlay para elevação no dark mode', () => {
    const source = readSrc('design-system/primitives/modal.tsx');
    expect(source).toContain('bg-[var(--surface-overlay)]');
    expect(source).not.toContain('bg-[var(--color-surface)]');
  });

  it('ModalHeader marca SVG como decorativo e amplia alvo de toque via IconButton', () => {
    const header = readSrc('design-system/primitives/modal-header.tsx');
    const iconButton = readSrc('design-system/primitives/icon-button.tsx');
    expect(header).toContain('aria-hidden="true"');
    expect(header).toContain('<IconButton');
    expect(iconButton).toContain('min-h-9 min-w-9');
  });

  it('ConsumerCreateModal trava fechamento durante pending e desabilita submit pós-sucesso', () => {
    const source = readSrc('app/painel/consumidores/components/consumer-create-modal.tsx');
    expect(source).toContain('!pending && onClose()');
    expect(source).toContain('aria-busy={pending}');
    expect(source).toContain('pending || state.ok');
  });

  it('INPUT_CLASS usa --border-strong para contraste >= 3:1 na borda do campo', () => {
    const source = readSrc('design-system/tokens/input.ts');
    expect(source).toContain('var(--border-strong)');
  });
});
