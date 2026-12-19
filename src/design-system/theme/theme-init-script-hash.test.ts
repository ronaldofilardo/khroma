import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { THEME_INIT_SCRIPT } from './theme-init-script';
import { THEME_INIT_SCRIPT_SHA256 } from './theme-init-script-hash';

describe('THEME_INIT_SCRIPT_SHA256', () => {
  it('corresponde exatamente ao hash SHA-256 de THEME_INIT_SCRIPT', () => {
    const expectedHash = createHash('sha256').update(THEME_INIT_SCRIPT).digest('base64');
    expect(THEME_INIT_SCRIPT_SHA256).toBe(expectedHash);
  });
});
