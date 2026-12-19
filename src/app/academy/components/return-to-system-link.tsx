'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AcademyIcon } from './icons';

function resolveSafeReturnHref(rawFrom: string | null): string {
  if (rawFrom !== null && rawFrom.startsWith('/painel') && !rawFrom.startsWith('//')) {
    return rawFrom;
  }
  return '/painel';
}

/** Link de retorno ao painel, validando `?from=` contra open-redirect. */
export function ReturnToSystemLink({ onNavigate }: { onNavigate?: () => void }) {
  const searchParams = useSearchParams();
  const targetHref = resolveSafeReturnHref(searchParams.get('from'));

  return (
    <Link href={targetHref} onClick={onNavigate} className="academy-btn academy-btn-primary w-full">
      <AcademyIcon name="arrow-right" className="h-4 w-4" />
      Voltar ao sistema
    </Link>
  );
}
