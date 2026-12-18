import clsx from 'clsx';

type BrandMarkSize = 'sm' | 'md' | 'lg';

type KhromaBrandMarkProps = {
  readonly showWordmark?: boolean;
  readonly size?: BrandMarkSize;
  readonly className?: string;
};

const SYMBOL_SIZE_CLASS: Record<BrandMarkSize, string> = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
};

const WORDMARK_SIZE_CLASS: Record<BrandMarkSize, string> = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-2xl',
};

const PETAL_PATH =
  'M 75 60 A 28 28 0 0 0 97.7 86.4 A 24 24 0 0 1 60 106 A 28 28 0 0 1 68.6 72.3 A 15 15 0 0 0 75 60 Z';
const PETAL_ANGLES = [0, 60, 120, 180, 240, 300] as const;

/** Símbolo em contorno oficial KHROMA + wordmark geométrico. */
export function KhromaBrandMark({
  showWordmark = true,
  size = 'sm',
  className,
}: KhromaBrandMarkProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-2.5',
        !className?.includes('text-') && 'text-[var(--text-primary)]',
        className,
      )}
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={clsx('shrink-0', SYMBOL_SIZE_CLASS[size])}
      >
        <circle cx="60" cy="60" r="9.5" />
        <circle cx="60" cy="60" r="12.5" />
        {PETAL_ANGLES.map((angle) => (
          <path key={angle} d={PETAL_PATH} transform={`rotate(${angle} 60 60)`} />
        ))}
      </svg>
      {showWordmark && (
        <span className={clsx('font-bold tracking-[0.04em] leading-none', WORDMARK_SIZE_CLASS[size])}>
          KHROMA
        </span>
      )}
    </span>
  );
}
