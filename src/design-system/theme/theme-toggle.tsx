'use client';

import { useEffect, useState } from 'react';
import { setThemePreferenceAction } from './theme-actions';
import type { ResolvedTheme } from './theme';

function readAppliedTheme(): ResolvedTheme {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme: ResolvedTheme): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = theme;
}

function SunIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
    </svg>
  );
}

/**
 * Alterna entre claro e escuro. A escolha explícita substitui a preferência do sistema
 * e fica salva em cookie para as próximas visitas.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<ResolvedTheme>('light');

  useEffect(() => {
    const syncTheme = () => setTheme(readAppliedTheme());
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  const nextTheme: ResolvedTheme = theme === 'dark' ? 'light' : 'dark';
  const label = nextTheme === 'dark' ? 'Ativar modo escuro' : 'Ativar modo claro';

  const handleClick = () => {
    const targetTheme: ResolvedTheme = readAppliedTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(targetTheme);
    setTheme(targetTheme);
    void setThemePreferenceAction(targetTheme).catch(() => undefined);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      title={label}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--surface-card)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--color-text-primary)]"
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
