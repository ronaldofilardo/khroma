import { vi } from 'vitest';

type ModelMock = {
  findMany: ReturnType<typeof vi.fn>; findUnique: ReturnType<typeof vi.fn>;
  findFirst: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn>;
  createMany: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn>;
  updateMany: ReturnType<typeof vi.fn>; delete: ReturnType<typeof vi.fn>; deleteMany: ReturnType<typeof vi.fn>;
  upsert: ReturnType<typeof vi.fn>;
  aggregate: ReturnType<typeof vi.fn>; count: ReturnType<typeof vi.fn>;
  groupBy: ReturnType<typeof vi.fn>;
};

type FakeTx = {
  $queryRaw: ReturnType<typeof vi.fn>;
  charge: ModelMock; chargeItem: ModelMock; closingReport: ModelMock; consumerAccount: ModelMock;
  contractItem: ModelMock; equipmentInventory: ModelMock; delinquencyPolicy: ModelMock;
  accessBlock: ModelMock; distributionRun: ModelMock; distributionLine: ModelMock;
  organization: ModelMock; operationalFeeEntry: ModelMock; asaasEvent: ModelMock;
  auditLog: ModelMock; supportDeadlineConfig: ModelMock;
  closingReportDispute: ModelMock; closingReportLine: ModelMock; closingComplementCharge: ModelMock;
  user: ModelMock; acceptance: ModelMock; legalDocumentVersion: ModelMock;
};

const mocks = vi.hoisted(() => {
  const createModel = () => ({
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    upsert: vi.fn(),
    aggregate: vi.fn(),
    count: vi.fn(),
    groupBy: vi.fn(),
  });
  const createTx = () => ({
    $queryRaw: vi.fn(),
    charge: createModel(), chargeItem: createModel(), closingReport: createModel(), consumerAccount: createModel(),
    contractItem: createModel(), equipmentInventory: createModel(), delinquencyPolicy: createModel(),
    accessBlock: createModel(), distributionRun: createModel(), distributionLine: createModel(),
    organization: createModel(), operationalFeeEntry: createModel(), asaasEvent: createModel(),
    auditLog: createModel(), supportDeadlineConfig: createModel(), closingReportDispute: createModel(),
    closingReportLine: createModel(), closingComplementCharge: createModel(), user: createModel(),
    acceptance: createModel(), legalDocumentVersion: createModel(),
  });
  return {
    createTx,
    tx: createTx() as FakeTx,
    permissions: [] as string[],
    systemCalls: 0,
  };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    (
      session: unknown,
      permission: string,
      callback: (tx: unknown, session: unknown) => Promise<unknown>,
    ) => {
      mocks.permissions.push(permission);
      return callback(mocks.tx, session);
    },
  ),
  executeSystemTransaction: vi.fn(
    async (callback: (tx: unknown) => Promise<unknown>) => {
      mocks.systemCalls += 1;
      return callback(mocks.tx);
    },
  ),
  executeAuthTransaction: vi.fn(),
  executeOperatorTransaction: vi.fn(),
  newCorrelationId: vi.fn(() => 'correlation-fixed'),
}));

export const harness = {
  get tx(): FakeTx {
    return mocks.tx;
  },
  set tx(value: FakeTx) {
    mocks.tx = value;
  },
  createTx: mocks.createTx,
  permissions: mocks.permissions,
  get systemCalls(): number {
    return mocks.systemCalls;
  },
  set systemCalls(value: number) {
    mocks.systemCalls = value;
  },
};
