import { ListPageSkeleton } from '@/app/painel/components/list-page-skeleton';

export default function SaudeFinanceiraLoading() {
  return <ListPageSkeleton label="Carregando saúde financeira" rowCount={5} />;
}
