'use client';

import { useCallback, useMemo, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import type { GeolocationPolicyValues } from '@/modules/locations/domain/location-types';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { InstallationLocationDto } from '@/app/painel/consumidores/location-dto';
import { AccountLocationContext, type OpenCheckinOptions } from './AccountLocationContext';

const LocationCheckinDrawer = dynamic(
  () => import('./LocationCheckinDrawer').then((mod) => mod.LocationCheckinDrawer),
  { ssr: false },
);

type DrawerState = {
  readonly open: boolean;
  readonly assetIds: readonly string[];
  readonly kind: 'REGISTER' | 'VALIDATE';
};

const CLOSED_DRAWER: DrawerState = { open: false, assetIds: [], kind: 'REGISTER' };

export function AccountLocationProvider(props: {
  readonly consumerAccountId: string;
  readonly accountName?: string;
  readonly items: readonly AssetDto[];
  readonly locations: readonly InstallationLocationDto[];
  readonly policy: GeolocationPolicyValues;
  readonly canCheckin: boolean;
  readonly canCreateLocation: boolean;
  readonly children: ReactNode;
}) {
  const [drawer, setDrawer] = useState<DrawerState>(CLOSED_DRAWER);
  const [lastNotice, setLastNotice] = useState<string | null>(null);
  const hardwareAssets = useMemo(
    () => props.items.filter((entry) => entry.isHardware && entry.replacedByItemId === null),
    [props.items],
  );

  const openCheckin = useCallback((options?: OpenCheckinOptions) => {
    setDrawer({
      open: true,
      assetIds: options?.assetIds ? [...options.assetIds] : [],
      kind: options?.kind ?? 'REGISTER',
    });
  }, []);

  const value = useMemo(
    () => ({ canCheckin: props.canCheckin, openCheckin, lastNotice, setLastNotice }),
    [props.canCheckin, openCheckin, lastNotice],
  );

  return (
    <AccountLocationContext.Provider value={value}>
      {props.children}
      {drawer.open && (
        <LocationCheckinDrawer
          consumerAccountId={props.consumerAccountId}
          accountName={props.accountName}
          hardwareAssets={hardwareAssets}
          locations={props.locations}
          policy={props.policy}
          canCreateLocation={props.canCreateLocation}
          initialSelectedIds={drawer.assetIds}
          scopedAssetIds={drawer.assetIds}
          initialKind={drawer.kind}
          onClose={() => setDrawer(CLOSED_DRAWER)}
          onProgressNotice={setLastNotice}
          onSaved={(message) => {
            setDrawer(CLOSED_DRAWER);
            setLastNotice(message);
          }}
        />
      )}
    </AccountLocationContext.Provider>
  );
}
