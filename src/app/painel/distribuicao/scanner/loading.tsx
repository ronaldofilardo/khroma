import { ListPageSkeleton } from '@/app/painel/components/list-page-skeleton';

export default function ScannerLoading() {
  return <ListPageSkeleton label="Carregando scanner de distribuição" rowCount={4} />;
}
