import type { ValidationResult } from '@/app/painel/consumidores/types/account-card';

export function getValidationToneClasses(tone: ValidationResult['tone']): string {
  switch (tone) {
    case 'success':
      return 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]';
    case 'warning':
      return 'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]';
    case 'error':
      return 'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]';
    default:
      return 'border-[var(--border-default)] bg-[var(--surface-inset)] text-[var(--text-secondary)]';
  }
}
