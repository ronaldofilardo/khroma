'use client';

import { useRef, type KeyboardEvent } from 'react';
import clsx from 'clsx';

type TabOption<TId extends string> = {
  readonly id: TId;
  readonly label: string;
  readonly count?: number;
};

type TabsProps<TId extends string> = {
  readonly ariaLabel: string;
  readonly options: readonly TabOption<TId>[];
  readonly activeId: TId;
  readonly onChange: (nextId: TId) => void;
  readonly variant?: 'pill' | 'underline';
};

/** Barra de abas acessível com setas, Home e End (WAI-ARIA Tabs Pattern). */
export function Tabs<TId extends string>({
  ariaLabel,
  options,
  activeId,
  onChange,
  variant = 'pill',
}: TabsProps<TId>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = options.length - 1;
    let targetIndex = -1;
    if (event.key === 'ArrowRight') targetIndex = index === last ? 0 : index + 1;
    if (event.key === 'ArrowLeft') targetIndex = index === 0 ? last : index - 1;
    if (event.key === 'Home') targetIndex = 0;
    if (event.key === 'End') targetIndex = last;
    if (targetIndex < 0) return;
    event.preventDefault();
    const targetOption = options[targetIndex];
    if (!targetOption) return;
    refs.current[targetIndex]?.focus();
    onChange(targetOption.id);
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={clsx(
        'flex overflow-x-auto border-b border-[var(--border-subtle)]',
        variant === 'pill' ? 'flex-wrap gap-2 pb-2' : 'gap-1 pb-px',
      )}
    >
      {options.map((option, index) => {
        const isActive = option.id === activeId;
        const activeCls =
          variant === 'pill'
            ? 'rounded-[var(--radius-md)] bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]'
            : 'border-b-2 border-[var(--accent-brand-text)] text-[var(--accent-brand-text)]';
        const idleCls =
          variant === 'pill'
            ? 'rounded-[var(--radius-md)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
            : 'border-b-2 border-transparent text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]';

        return (
          <button
            key={option.id}
            ref={(node) => { refs.current[index] = node; }}
            type="button"
            role="tab"
            tabIndex={isActive ? 0 : -1}
            aria-selected={isActive}
            onClick={() => onChange(option.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={clsx(
              'inline-flex items-center gap-2 whitespace-nowrap px-3.5 py-1.5 text-xs font-semibold transition-colors',
              isActive ? activeCls : idleCls,
            )}
          >
            <span>{option.label}</span>
            {option.count !== undefined && (
              <span
                className={clsx(
                  'rounded-full px-2 py-0.5 text-xs font-semibold',
                  isActive && variant === 'pill'
                    ? 'bg-[var(--surface-scrim)] text-[var(--accent-brand-contrast)]'
                    : isActive
                      ? 'bg-[var(--accent-brand-subtle)] text-[var(--accent-brand-text)]'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]',
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
