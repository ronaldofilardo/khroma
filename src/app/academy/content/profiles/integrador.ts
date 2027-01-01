import type { AcademyPage } from '../types';
import { INTEGRADOR_INICIO_SECTIONS } from './integrador-inicio';
import { INTEGRADOR_LEADS_NOTIFICACOES_SECTIONS } from './integrador-leads-notificacoes';
import { INTEGRADOR_CLIENTES_SECTIONS } from './integrador-clientes';
import { INTEGRADOR_CAMPO_SECTIONS } from './integrador-campo';
import { INTEGRADOR_EQUIPAMENTOS_SECTIONS } from './integrador-equipamentos';
import { INTEGRADOR_FINANCEIRO_SECTIONS } from './integrador-financeiro';
import { INTEGRADOR_APOIO_SECTIONS } from './integrador-apoio';

export const INTEGRADOR_PAGE: AcademyPage = {
  slug: 'integrador',
  kind: 'profile',
  title: 'Manual do Integrador',
  description: 'Passo a passo simples: clientes, equipamentos, localização por GPS e cobrança pelo seu Asaas.',
  icon: 'handshake',
  pills: ['INTEGRADOR', 'Guia passo a passo', 'Clientes + Campo + Financeiro'],
  summary:
    'Você atende os clientes finais do começo ao fim: recebe contatos, cadastra clientes, confere equipamentos, registra o GPS no local e acompanha os pagamentos.',
  sections: [
    ...INTEGRADOR_INICIO_SECTIONS,
    ...INTEGRADOR_LEADS_NOTIFICACOES_SECTIONS,
    ...INTEGRADOR_CLIENTES_SECTIONS,
    ...INTEGRADOR_CAMPO_SECTIONS,
    ...INTEGRADOR_EQUIPAMENTOS_SECTIONS,
    ...INTEGRADOR_FINANCEIRO_SECTIONS,
    ...INTEGRADOR_APOIO_SECTIONS,
  ],
};
