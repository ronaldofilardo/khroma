import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { hasRolePermission } from '@/server/role-permissions';
import { getIntegratorAccountDetail } from '@/modules/contracts/server/integrator-account-detail-read-service';
import { listIntegratorAvailableStock } from '@/modules/equipment/server/equipment-custody-read';
import { getIntegratorRoutingInfo } from '@/modules/equipment/server/equipment-request-read';
import { getAccountLocationsPanel } from '@/modules/locations/server/location-panel-read';
import { toPanelDto } from '@/app/painel/consumidores/panel-serialization';
import { toConsumerEditDto } from '@/app/painel/consumidores/consumer-edit-dto';
import { extractPendingReceivedForAccount } from '@/app/painel/consumidores/received-equipment-dto';
import { AccountCard } from '@/app/painel/consumidores/components/account-card';
import { AccountPageBreadcrumb } from '@/app/painel/consumidores/components/account-page-breadcrumb';
import { ConsumerEditButton } from '@/app/painel/consumidores/components/consumer-edit-button';
import { AccountLocationBar } from '@/app/painel/consumidores/components/location/AccountLocationBar';
import { AccountLocationProvider } from '@/app/painel/consumidores/components/location/AccountLocationProvider';

export const metadata = { title: 'Cliente' };

function resolveComposerPreset(
  query: { readonly tab?: string; readonly productId?: string; readonly serial?: string },
  products: readonly { readonly id: string; readonly name: string }[],
) {
  const validTabs = new Set(['catalog', 'services', 'non-khroma', 'kit']);
  const tab = query.tab && validTabs.has(query.tab) ? (query.tab as 'catalog' | 'services' | 'non-khroma' | 'kit') : undefined;
  const selectedProductId = query.productId?.trim() || '';
  const serialNumberInput = query.serial?.trim() || '';
  if (!tab && !selectedProductId && !serialNumberInput) return undefined;
  const productName = products.find((prod) => prod.id === selectedProductId)?.name;
  const descriptionInput = productName && serialNumberInput ? `${productName} — ${serialNumberInput}` : undefined;
  return { activeTab: tab ?? 'catalog', selectedProductId, serialNumberInput, descriptionInput };
}

export default async function ConsumerAccountPage({
  params,
  searchParams,
}: {
  readonly params: Promise<{ readonly accountId: string }>;
  readonly searchParams: Promise<{ readonly tab?: string; readonly productId?: string; readonly serial?: string }>;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (session.role !== 'INTEGRADOR' && session.role !== 'FUNCIONARIO') redirect('/painel');

  const [{ accountId }, query] = await Promise.all([params, searchParams]);
  const canManage = session.role === 'INTEGRADOR';
  const canReadBilling = hasRolePermission(session.role, 'billing:read');
  const canCheckin = hasRolePermission(session.role, 'location:checkin');
  const canCreateLocation = hasRolePermission(session.role, 'location:create');
  const [rawDetail, availableStock, routingInfo, locationPanel] = await Promise.all([
    getIntegratorAccountDetail(session, accountId),
    listIntegratorAvailableStock(session),
    canManage ? getIntegratorRoutingInfo(session) : Promise.resolve(null),
    getAccountLocationsPanel(session, accountId),
  ]);
  if (rawDetail === null) redirect('/painel/consumidores');

  const panel = toPanelDto(rawDetail, new Date(), availableStock, rawDetail.installedBundles, { canReadBilling });
  const account = panel.accounts[0];
  const rawAccount = rawDetail.accounts[0];
  if (account === undefined || rawAccount === undefined) redirect('/painel/consumidores');
  const pendingReceivedEquipments = extractPendingReceivedForAccount(availableStock, account.id, account.items);
  const initialComposerPreset = resolveComposerPreset(query, panel.products);
  const editDto = canManage ? toConsumerEditDto(rawAccount) : null;

  return (
    <div className="flex flex-col gap-6">
      <AccountPageBreadcrumb
        accountName={account.name}
        kindLabel={account.kindLabel}
        editAction={editDto ? <ConsumerEditButton account={editDto} /> : undefined}
      />
      <AccountLocationProvider
        consumerAccountId={account.id}
        accountName={account.name}
        items={account.items}
        locations={locationPanel.locations}
        policy={locationPanel.policy}
        canCheckin={canCheckin}
        canCreateLocation={canCreateLocation}
      >
        <AccountLocationBar
          consumerAccountId={account.id}
          items={account.items}
          locations={locationPanel.locations}
          policy={locationPanel.policy}
          canCheckin={canCheckin}
          pendingReceivedCount={pendingReceivedEquipments.length}
          canManage={canManage}
        />
        <AccountCard
          account={account}
          products={panel.products}
          canManage={canManage}
          showAccountName={false}
          requestRouting={routingInfo}
          initialComposerPreset={initialComposerPreset}
          pendingReceivedEquipments={pendingReceivedEquipments}
        />
      </AccountLocationProvider>
    </div>
  );
}
