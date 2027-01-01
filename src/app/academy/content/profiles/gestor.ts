import type { AcademyPage } from '../types';
import { GESTOR_CARTEIRA_SECTIONS } from './gestor-carteira';
import { GESTOR_LEADS_SAUDE_SECTIONS } from './gestor-leads-saude';
import { GESTOR_EXTRATO_SECTIONS } from './gestor-extrato';
import { GESTOR_OPERACAO_SECTIONS } from './gestor-operacao';
import { GESTOR_DISTRIBUICAO_SECTIONS } from './gestor-distribuicao';

export const GESTOR_PAGE: AcademyPage = {
  slug: 'gestor',
  kind: 'profile',
  title: 'Manual do Gestor Regional',
  description: 'Carteira regional, saúde financeira, leads, Extrato B2B e NF de repasse, aba Financeiro B2B, contestações e distribuição.',
  icon: 'briefcase',
  pills: ['GESTOR', 'Carteira regional', 'Rede comercial'],
  summary:
    'O Gestor Regional acompanha a saúde e a aba Financeiro B2B dos integradores, delega leads, habilita o Asaas dos parceiros, resolve contestações, envia NF de repasse no Extrato B2B e acompanha Equipamentos & Pedidos da carteira (ou opera o estoque se for distribuidor).',
  sections: [
    ...GESTOR_CARTEIRA_SECTIONS,
    ...GESTOR_LEADS_SAUDE_SECTIONS,
    ...GESTOR_EXTRATO_SECTIONS,
    ...GESTOR_OPERACAO_SECTIONS,
    ...GESTOR_DISTRIBUICAO_SECTIONS,
  ],
};
