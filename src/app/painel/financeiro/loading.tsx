import { ListPageSkeleton } from '@/app/painel/components/list-page-skeleton';

export default function FinanceiroLoading() {
  return <ListPageSkeleton label="Carregando financeiro" rowCount={5} />;
}
