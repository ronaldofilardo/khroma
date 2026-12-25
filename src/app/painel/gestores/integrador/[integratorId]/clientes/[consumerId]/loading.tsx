import { ListPageSkeleton } from '@/app/painel/components/list-page-skeleton';

export default function GestorConsumerLoading() {
  return <ListPageSkeleton label="Carregando cliente" rowCount={5} />;
}
