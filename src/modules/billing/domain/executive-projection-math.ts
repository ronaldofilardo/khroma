import { roundAmount } from './decimal-rules';
import type { ProjectionInput, ProjectionPoint } from './executive-projection-types';

export function computeUnitNetMonthlyMargin(input: ProjectionInput): number {
  const grossMonthly = input.comodatoMonthlyPrice + input.serviceMonthlyPrice;
  const serviceRepass = input.serviceMonthlyPrice * ((input.supplierSharePercent + input.managerSharePercent) / 100);
  const taxes = grossMonthly * (input.taxPercent / 100);
  const collectionLoss = grossMonthly * (input.delinquencyPercent / 100);
  const freightRma = input.comodatoMonthlyPrice * (input.freightRmaPercent / 100);
  return roundAmount(grossMonthly - serviceRepass - taxes - collectionLoss - freightRma - input.gatewayFeePerUnit);
}

export function computeUnitPayback(input: ProjectionInput): number | null {
  const margin = computeUnitNetMonthlyMargin(input);
  if (margin <= 0 || input.hardwareUnitCost <= 0) return null;
  return Math.ceil(input.hardwareUnitCost / margin);
}

export function computeMonthlyPoint(
  month: number,
  activeUnits: number,
  input: ProjectionInput,
  previousCumulative: number,
): ProjectionPoint {
  const comodatoGross = activeUnits * input.comodatoMonthlyPrice;
  const serviceGross = activeUnits * input.serviceMonthlyPrice;
  const grossTotal = comodatoGross + serviceGross;
  const netCashIn = roundAmount(grossTotal * (1 - input.delinquencyPercent / 100));
  const purchasedThisMonth = month > input.supplierPaymentDelayMonths ? input.monthlyUnits : 0;
  const churnedUnits = activeUnits * (input.monthlyChurnPercent / 100);
  const recoveryCredit = churnedUnits * input.hardwareUnitCost * (input.hardwareRecoveryPercent / 100) * 0.5;
  const capexOut = purchasedThisMonth * input.hardwareUnitCost;
  const repassOut = serviceGross * ((input.supplierSharePercent + input.managerSharePercent) / 100);
  const taxAndOpsOut = grossTotal * (input.taxPercent / 100) + comodatoGross * (input.freightRmaPercent / 100) + activeUnits * input.gatewayFeePerUnit;
  const totalCashOut = roundAmount(Math.max(0, capexOut + repassOut + taxAndOpsOut - recoveryCredit));
  const monthlyCashFlow = roundAmount(netCashIn - totalCashOut);
  return {
    month,
    activeUnits: Math.round(activeUnits),
    grossComodatoRevenue: roundAmount(comodatoGross),
    grossServiceRevenue: roundAmount(serviceGross),
    netCashIn,
    totalCashOut,
    monthlyCashFlow,
    cumulativeCashFlow: roundAmount(previousCumulative + monthlyCashFlow),
  };
}
