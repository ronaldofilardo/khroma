import { Pagination } from '@/design-system/primitives/pagination';

type PortfolioPaginationProps = {
  readonly page: number;
  readonly totalPages: number;
  readonly totalCount: number;
  readonly search?: string;
  readonly integratorId?: string;
};

function buildPageHref(targetPage: number, search?: string, integratorId?: string): string {
  const params = new URLSearchParams();
  if (search) params.set('busca', search);
  if (integratorId) params.set('integrador', integratorId);
  if (targetPage > 1) params.set('pagina', String(targetPage));
  const query = params.toString();
  return query ? `/painel/integradores?${query}` : '/painel/integradores';
}

export function PortfolioPagination({
  page,
  totalPages,
  totalCount,
  search,
  integratorId,
}: PortfolioPaginationProps) {
  return (
    <Pagination
      ariaLabel="Paginação de clientes finais da carteira"
      page={page}
      totalPages={totalPages}
      totalCount={totalCount}
      itemLabel="clientes finais"
      getHref={(targetPage) => buildPageHref(targetPage, search, integratorId)}
    />
  );
}
