import { ListPageSkeleton } from '@/app/painel/components/list-page-skeleton';

export default function ConsumerAccountLoading() {
  return <ListPageSkeleton label="Carregando dados do cliente" rowCount={5} />;
}
