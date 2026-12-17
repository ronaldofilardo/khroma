'use client';

type FeedbackBannerProps = {
  readonly feedback: { readonly ok: boolean; readonly message: string } | null;
};

export function FeedbackBanner({ feedback }: FeedbackBannerProps) {
  if (!feedback) return null;
  return (
    <div
      className={`p-2.5 rounded-lg text-xs font-semibold ${
        feedback.ok
          ? 'bg-[var(--status-active-surface)] border border-[var(--status-active-border)] text-[var(--status-active-text)]'
          : 'bg-[var(--status-danger-surface)] border border-[var(--status-danger-border)] text-[var(--status-danger-text)]'
      }`}
    >
      {feedback.message}
    </div>
  );
}
