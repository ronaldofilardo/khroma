import type { Prisma } from '@prisma/client';

export type ReportLineDraft = Prisma.ClosingReportLineCreateWithoutReportInput & {
  readonly amount: number;
};
