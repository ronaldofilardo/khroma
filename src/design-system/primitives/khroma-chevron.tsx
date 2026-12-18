import clsx from 'clsx';

type KhromaChevronProps = {
  readonly className?: string;
};

/** Seta dupla oficial KHROMA (`>>`) em traço fino para sequência e leitura. */
export function KhromaChevron({ className }: KhromaChevronProps) {
  return (
    <svg
      viewBox="0 0 16 12"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={clsx('inline-block h-3 w-4 shrink-0', className)}
    >
      <path d="M2 2l4 4-4 4" />
      <path d="M9 2l4 4-4 4" />
    </svg>
  );
}
