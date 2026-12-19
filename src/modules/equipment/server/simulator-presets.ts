import type { EntitlementEvaluationInput, HardwareOrigin } from '../domain/entitlement-types';

export type SimulatorScenario =
  | 'REAL'
  | 'NORMAL'
  | 'CAMERA_TERCEIRO'
  | 'COMODATO_VENCIDO'
  | 'INADIMPLENCIA_INTEGRADOR'
  | 'INADIMPLENCIA_CONSUMIDOR'
  | 'TROCA_RMA'
  | 'DESLIGADO_MANUAL'
  | 'HARDWARE_INEXISTENTE';

type SandboxScenario = Exclude<SimulatorScenario, 'REAL'>;

export const SCENARIO_PRESETS: Record<
  SandboxScenario,
  (serialNumber: string, origin: HardwareOrigin) => EntitlementEvaluationInput
> = {
  NORMAL: (serialNumber, hardwareOrigin) => ({
    serialNumber, hardwareOrigin, equipmentFound: true, equipmentStatus: 'INSTALADO', itemStatus: 'LIGADO', activationStatus: 'ATIVO', hasIntegratorBlock: false, hasConsumerBlock: false, hasComodatoDefault: false,
  }),
  CAMERA_TERCEIRO: (serialNumber) => ({
    serialNumber, hardwareOrigin: 'THIRD_PARTY', equipmentFound: false, equipmentStatus: null, itemStatus: 'LIGADO', activationStatus: 'ATIVO', hasIntegratorBlock: false, hasConsumerBlock: false, hasComodatoDefault: false,
  }),
  COMODATO_VENCIDO: (serialNumber, hardwareOrigin) => ({
    serialNumber, hardwareOrigin, equipmentFound: true, equipmentStatus: 'INSTALADO', itemStatus: 'LIGADO', activationStatus: 'ATIVO', hasIntegratorBlock: false, hasConsumerBlock: false, hasComodatoDefault: true,
  }),
  INADIMPLENCIA_INTEGRADOR: (serialNumber, hardwareOrigin) => ({
    serialNumber, hardwareOrigin, equipmentFound: true, equipmentStatus: 'INSTALADO', itemStatus: 'LIGADO', activationStatus: 'ATIVO', hasIntegratorBlock: true, hasConsumerBlock: false, hasComodatoDefault: false,
  }),
  INADIMPLENCIA_CONSUMIDOR: (serialNumber, hardwareOrigin) => ({
    serialNumber, hardwareOrigin, equipmentFound: true, equipmentStatus: 'INSTALADO', itemStatus: 'LIGADO', activationStatus: 'ATIVO', hasIntegratorBlock: false, hasConsumerBlock: true, hasComodatoDefault: false,
  }),
  TROCA_RMA: (serialNumber, hardwareOrigin) => ({
    serialNumber, hardwareOrigin, equipmentFound: true, equipmentStatus: 'RMA_DEFEITO', itemStatus: 'LIGADO', activationStatus: 'ATIVO', hasIntegratorBlock: false, hasConsumerBlock: false, hasComodatoDefault: false,
  }),
  DESLIGADO_MANUAL: (serialNumber, hardwareOrigin) => ({
    serialNumber, hardwareOrigin, equipmentFound: true, equipmentStatus: 'INSTALADO', itemStatus: 'DESLIGADO', activationStatus: 'DESATIVADO', hasIntegratorBlock: false, hasConsumerBlock: false, hasComodatoDefault: false,
  }),
  HARDWARE_INEXISTENTE: (serialNumber) => ({
    serialNumber, hardwareOrigin: 'KHROMA', equipmentFound: false, equipmentStatus: null, itemStatus: null, activationStatus: null, hasIntegratorBlock: false, hasConsumerBlock: false, hasComodatoDefault: false,
  }),
};
