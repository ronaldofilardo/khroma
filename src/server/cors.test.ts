import { describe, expect, it } from 'vitest';
import { isOriginAllowed } from './cors';

describe('isOriginAllowed', () => {
  it('retorna false para origin null', () => {
    expect(isOriginAllowed(null)).toBe(false);
  });

  it('permite mesma origem quando origin coincide com selfOrigin', () => {
    expect(isOriginAllowed('https://khroma-jade.vercel.app', 'https://khroma-jade.vercel.app')).toBe(true);
    expect(isOriginAllowed('http://localhost:3000', 'http://localhost:3000')).toBe(true);
  });

  it('bloqueia origem diferente se não constar na allowlist', () => {
    expect(isOriginAllowed('https://malicious-site.com', 'https://khroma-jade.vercel.app')).toBe(false);
  });
});
