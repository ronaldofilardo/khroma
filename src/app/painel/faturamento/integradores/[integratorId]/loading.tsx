import { ListPageSkeleton } from '@/app/painel/components/list-page-skeleton';

export default function FaturamentoIntegratorLoading() {
  return <ListPageSkeleton label="Carregando faturamento do integrador" rowCount={5} />;
}
