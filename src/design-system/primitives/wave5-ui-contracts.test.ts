import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findWave5Gaps } from './wave5-contracts.helpers';

const GAPS = findWave5Gaps(path.resolve(process.cwd(), 'src'));

describe('contratos de encerramento — Onda 5', () => {
  it('elimina micro-fontes text-[8px] e text-[9px]', () => {
    expect(GAPS.text89).toEqual([]);
  });

  it('elimina símbolos unicode de UI (✓ ✕ ⚠ ℹ ▲ ▼ ▶ ↕ ★)', () => {
    expect(GAPS.unicode).toEqual([]);
  });

  it('elimina labels uppercase + tracking-* (Hallmark 67)', () => {
    expect(GAPS.uppercaseTrack).toEqual([]);
  });

  it('todos os formulários em modais/drawers declaram aria-busy', () => {
    expect(GAPS.modalNoBusy).toEqual([]);
  });

  it('nenhum campo/elemento interativo remove outline com focus:outline-none sem substituto', () => {
    expect(GAPS.inputOutlineNone).toEqual([]);
  });
});
