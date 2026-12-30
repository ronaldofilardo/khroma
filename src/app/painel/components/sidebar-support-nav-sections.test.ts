import { describe, expect, it } from 'vitest';
import { getSupportNavSections } from './sidebar-support-nav-sections';

describe('getSupportNavSections', () => {
  it('labels support configuration as Setup without changing its destination', () => {
    const items = getSupportNavSections().flatMap((section) => section.items);
    expect(items.find((item) => item.href === '/painel/configuracoes')).toEqual({
      label: 'Setup',
      href: '/painel/configuracoes',
    });
  });
});
