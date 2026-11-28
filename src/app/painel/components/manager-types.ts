import type { IntegratorItem } from './integrator-fields';

export type ManagerItem = {
  readonly id: string;
  readonly name: string;
  readonly isDistributor: boolean;
  readonly commissionPercent?: number;
  readonly users: readonly {
    readonly id: string;
    readonly fullName: string;
    readonly email: string;
    readonly status?: string;
  }[];
  readonly integrators: readonly IntegratorItem[];
  readonly routes?: readonly {
    readonly ddd: string;
    readonly regionName: string;
  }[];
};
