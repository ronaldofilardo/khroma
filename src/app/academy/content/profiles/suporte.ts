import type { AcademyPage } from '../types';
import { SUPORTE_OPERACAO_SECTIONS } from './suporte-operacao';
import { SUPORTE_FINANCEIRO_SECTIONS } from './suporte-financeiro';
import { SUPORTE_ESTOQUE_CONFIG_SECTIONS } from './suporte-estoque-config';
import { SUPORTE_PLATAFORMA_SECTIONS } from './suporte-plataforma';

export const SUPORTE_PAGE: AcademyPage = {
  slug: 'suporte',
  kind: 'profile',
  title: 'Manual do Suporte Global',
  description:
    'Operação completa da plataforma: leads, roteamento, rede comercial, faturamento, estoque, demanda, auditoria e jurídico.',
  icon: 'life-buoy',
  pills: ['SUPORTE', 'Acesso restrito', 'Todas as abas'],
  summary:
    'O SUPORTE administra o ecossistema inteiro: roteia leads por DDD, gerencia gestores e integradores, opera faturamento e repasses, consolida compras, controla o simulador XEQMATE e audita eventos e documentos legais.',
  sections: [
    ...SUPORTE_OPERACAO_SECTIONS,
    ...SUPORTE_FINANCEIRO_SECTIONS,
    ...SUPORTE_ESTOQUE_CONFIG_SECTIONS,
    ...SUPORTE_PLATAFORMA_SECTIONS,
  ],
};
