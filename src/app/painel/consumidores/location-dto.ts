export type AssetLocationSummaryDto = {
  readonly locationId: string | null;
  readonly locationName: string | null;
  readonly subdivisionName: string | null;
  readonly pointId: string | null;
  readonly pointName: string | null;
  readonly isIndoor: boolean;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracyMeters: number | null;
  readonly lastValidatedAt: string | null;
  readonly proofMethod: string | null;
};

export type LocationSubdivisionOptionDto = {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
};

export type LocationPointOptionDto = {
  readonly id: string;
  readonly subdivisionId: string | null;
  readonly name: string;
  readonly isIndoor: boolean;
};

export type InstallationLocationDto = {
  readonly id: string;
  readonly name: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracyMeters: number | null;
  readonly radiusMeters: number;
  readonly addressSnapshot: string | null;
  readonly expiresAt: string | null;
  readonly subdivisions: readonly LocationSubdivisionOptionDto[];
  readonly points: readonly LocationPointOptionDto[];
};

export type RawAssetLocationFields = {
  readonly latitude?: { toString(): string } | number | null;
  readonly longitude?: { toString(): string } | number | null;
  readonly accuracyMeters?: number | null;
  readonly lastLocationValidatedAt?: Date | null;
  readonly locationProofMethod?: string | null;
  readonly installationPoint?: {
    readonly id: string;
    readonly name: string;
    readonly isIndoor: boolean;
    readonly subdivision?: { readonly name: string } | null;
    readonly location?: {
      readonly id: string;
      readonly name: string;
      readonly latitude: { toString(): string } | number | null;
      readonly longitude: { toString(): string } | number | null;
      readonly accuracyMeters: number | null;
    } | null;
  } | null;
};
