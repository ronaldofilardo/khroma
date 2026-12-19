/** Dados de vínculo empresa×produto enviados pelo formulário (criação e edição). */
export type CompanyProductLinkInput = {
  readonly createNewProduct?: boolean;
  readonly productId?: string;
  readonly confirmReplacement?: boolean;
  readonly productCode?: string;
  readonly productName?: string;
  readonly productDescription?: string;
  readonly isHardware?: boolean;
  readonly hasComodato?: boolean;
  readonly comodatoMonths?: number;
  readonly priceAmount?: number;
  readonly repassAmount?: number;
  readonly supplierShareAmount?: number;
  readonly gestorRepassAmount?: number;
  readonly suporteRepassAmount?: number;
};
