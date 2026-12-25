import { ListPageSkeleton } from '@/app/painel/components/list-page-skeleton';

export default function DistribuicaoLoading() {
  return <ListPageSkeleton label="Carregando estoque e distribuição" rowCount={6} />;
}
