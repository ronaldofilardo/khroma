'use client';

import { useActionState } from 'react';
import { initialFormState } from '@/lib/form-state';
import { upsertDddRouteAction } from '@/app/painel/leads/leads-actions';
import { DddRouteForm } from './ddd-route-form';
import type { PartnerOption } from './partner-option';
import { DddRouteTable, type RouteRecord } from './ddd-route-table';

export type { RouteRecord, PartnerOption };

export interface DddRoutesManagerProps {
  readonly routes: readonly RouteRecord[];
  readonly partners: readonly PartnerOption[];
}

export function DddRoutesManager({ routes, partners }: DddRoutesManagerProps) {
  const [formState, formAction, isPending] = useActionState(
    upsertDddRouteAction,
    initialFormState,
  );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <DddRouteForm
        formState={formState}
        formAction={formAction}
        isPending={isPending}
        partners={partners}
      />
      <DddRouteTable routes={routes} partners={partners} />
    </div>
  );
}
