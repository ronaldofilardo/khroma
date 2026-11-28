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
          ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
          : 'bg-red-500/10 border border-red-500/30 text-red-400'
      }`}
    >
      {feedback.message}
    </div>
  );
}
