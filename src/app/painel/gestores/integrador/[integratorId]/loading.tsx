import { ListPageSkeleton } from '@/app/painel/components/list-page-skeleton';

export default function GestorIntegratorLoading() {
  return <ListPageSkeleton label="Carregando integrador" rowCount={5} />;
}
