import { ListPageSkeleton } from '@/app/painel/components/list-page-skeleton';

export default function FaturamentoIntegratorAsaasLoading() {
  return <ListPageSkeleton label="Carregando conta Asaas do integrador" rowCount={4} />;
}
