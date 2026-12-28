'use client';

import { Pagination } from '@/design-system/primitives/pagination';

type Props = {
  readonly page: number;
  readonly totalPages: number;
  readonly totalCount: number;
  readonly isLoading: boolean;
  readonly onChangePage: (page: number) => void;
};

export function SaudeFinanceiraPagination({
  page,
  totalPages,
  totalCount,
  isLoading,
  onChangePage,
}: Props) {
  return (
    <Pagination
      ariaLabel="Paginação de saúde financeira"
      page={page}
      totalPages={totalPages}
      totalCount={totalCount}
      isLoading={isLoading}
      onChangePage={onChangePage}
    />
  );
}
