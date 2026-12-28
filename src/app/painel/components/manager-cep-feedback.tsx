export function ManagerCepFeedback({
  loading,
  discrepancy,
}: {
  readonly loading: boolean;
  readonly discrepancy: string | null;
}) {
  if (loading) {
    return <span className="mt-1 block text-xs text-[var(--text-muted)]">Cruzando CEP...</span>;
  }
  if (discrepancy) {
    return <span className="mt-1 block text-xs text-[var(--status-pending-text)]">{discrepancy}</span>;
  }
  return null;
}
