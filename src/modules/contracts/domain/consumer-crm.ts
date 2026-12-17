export const CRM_ACCOUNT_SERVICE_CODE = 'KMC-0101';
export const CRM_APP_SERVICE_CODE = CRM_ACCOUNT_SERVICE_CODE;
export const CRM_BASE_SERVICE_CODE = CRM_ACCOUNT_SERVICE_CODE;
export const CRM_APP_SERVICE_DESCRIPTION = 'Licença de Uso CRM / App Khroma';

export function isCrmManagedServiceCode(code: string): boolean {
  return code === CRM_ACCOUNT_SERVICE_CODE;
}
