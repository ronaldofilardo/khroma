export type EquipmentMovementEntryDto = {
  readonly id: string;
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly fromOrgName: string | null;
  readonly toOrgName: string | null;
  readonly requestId: string | null;
  readonly requestCode: string | null;
  readonly reason: string | null;
  readonly occurredAt: string;
};

export type EquipmentTimelineDto = {
  readonly serialNumber: string;
  readonly productLabel: string;
  readonly status: string;
  readonly activationStatus: string | null;
  readonly replacedBySerial: string | null;
  readonly replacesSerial: string | null;
  readonly parentSerial: string | null;
  readonly components: ReadonlyArray<{ readonly serialNumber: string; readonly status: string }>;
  readonly movements: readonly EquipmentMovementEntryDto[];
};
