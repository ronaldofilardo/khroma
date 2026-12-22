import type { AcademyPage } from '../types';
import { GESTOR_CARTEIRA_SECTIONS } from './gestor-carteira';
import { GESTOR_OPERACAO_SECTIONS } from './gestor-operacao';
import { GESTOR_DISTRIBUICAO_SECTIONS } from './gestor-distribuicao';

export const GESTOR_PAGE: AcademyPage = {
  slug: 'gestor',
  kind: 'profile',
  title: 'Manual do Gestor Regional',
  description: 'Carteira regional, saúde financeira, leads, extrato de repasse, integradores, contestações e distribuição.',
  icon: 'briefcase',
  pills: ['GESTOR', 'Carteira regional', 'Rede comercial'],
  summary:
    'O Gestor Regional acompanha a saúde dos integradores, distribui leads, habilita o Asaas dos parceiros, resolve contestações, vê o extrato de repasse e — se for distribuidor — gerencia o estoque da região.',
  sections: [
    ...GESTOR_CARTEIRA_SECTIONS,
    ...GESTOR_OPERACAO_SECTIONS,
    ...GESTOR_DISTRIBUICAO_SECTIONS,
  ],
};
