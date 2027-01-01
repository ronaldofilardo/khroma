import type { AcademyPage } from '../types';
import { SUPORTE_OPERACAO_SECTIONS } from './suporte-operacao';
import { SUPORTE_FINANCEIRO_SECTIONS } from './suporte-financeiro';
import { SUPORTE_APURACAO_SECTIONS } from './suporte-apuracao';
import { SUPORTE_ESTOQUE_SECTIONS } from './suporte-estoque';
import { SUPORTE_SETUP_SECTIONS } from './suporte-setup';
import { SUPORTE_PLATAFORMA_SECTIONS } from './suporte-plataforma';

export const SUPORTE_PAGE: AcademyPage = {
  slug: 'suporte',
  kind: 'profile',
  title: 'Manual do Suporte Global',
  description:
    'Operação completa da plataforma: leads, rede comercial, Visão Executiva, faturamento, apuração com NF, estoque, Setup (Usuários), Processador, auditoria e jurídico.',
  icon: 'life-buoy',
  pills: ['SUPORTE', 'Acesso restrito', 'Todas as abas'],
  summary:
    'O SUPORTE administra o ecossistema inteiro: roteia leads por DDD, acompanha a Visão Executiva, gerencia Setup e usuários (SUPORTE e PROCESSADOR), opera faturamento e repasses com NF, consolida compras, controla o simulador de sinal XEQMATE e audita eventos legais.',
  sections: [
    ...SUPORTE_OPERACAO_SECTIONS,
    ...SUPORTE_FINANCEIRO_SECTIONS,
    ...SUPORTE_APURACAO_SECTIONS,
    ...SUPORTE_ESTOQUE_SECTIONS,
    ...SUPORTE_SETUP_SECTIONS,
    ...SUPORTE_PLATAFORMA_SECTIONS,
  ],
};
