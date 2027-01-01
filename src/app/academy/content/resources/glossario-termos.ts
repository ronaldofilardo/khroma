import type { AcademySection } from '../types';

export const GLOSSARIO_EXTRA_SECTIONS: readonly AcademySection[] = [
  {
    id: 'localizacao-notificacoes',
    title: 'Localização, avisos e cobrança direta',
    blocks: [
      {
        type: 'defgrid',
        items: [
          { term: 'Check-in de Localização', definition: 'Registro feito pelo celular no local onde o aparelho foi instalado (GPS ou QR Code).' },
          { term: 'Prova Forte', definition: 'Confirmação presencial lendo o QR Code da etiqueta ou digitando o número de série.' },
          { term: 'Aguardando Localização', definition: 'Etiqueta de item já pago que ainda espera o check-in de GPS para ativar.' },
          { term: 'Central de Notificações', definition: 'Tela aberta pelo sino no topo com recados e tarefas do seu perfil.' },
          { term: 'Pendência e Aviso', definition: 'Pendência exige ação para sumir; Aviso é só informativo e fica visível por 30 dias após lido.' },
          { term: 'Semáforo de Saúde Financeira', definition: 'Cores (Saudável, Atenção, Crítico) que mostram a situação da carteira sem expor valores.' },
          { term: 'Chave de API (Asaas)', definition: 'Código secreto criado no Asaas para ligar sua conta ao KHROMA e gerar links automáticos.' },
          { term: 'Trava Comercial', definition: 'Bloqueio de edição do prazo contratual após pedir equipamento ou gerar o 1º boleto.' },
          { term: 'Retirada de Comodato (30 dias)', definition: 'Prazo para devolver ou reinstalar equipamento retirado de um cliente sem multa de 20%.' },
          { term: 'Categoria de Hardware', definition: 'Tipo do aparelho (câmera, totem, painel, conectividade). Só câmeras recebem serviços extras.' },
          { term: 'NF de Repasse', definition: 'Nota fiscal enviada pelo Gestor em /painel/extrato (ou registrada para o Fornecedor em /painel/apuracao) para validar o pagamento do repasse mensal.' },
          { term: 'Visão Consolidada', definition: 'Aba inicial de Estoque e Equipamentos com indicadores e tabelas agrupadas de equipamentos e serviços.' },
          { term: 'Faixa de Fluxo', definition: 'Barra recolhível "Entenda o fluxo completo" no topo do painel com etapas da rotina e atalhos.' },
        ],
      },
    ],
  },
  {
    id: 'plataforma',
    title: 'Plataforma & segurança',
    blocks: [
      {
        type: 'defgrid',
        items: [
          { term: 'SUPORTE', definition: 'Papel com acesso global: leads, faturamento, estoque, auditoria e jurídico.' },
          { term: 'RLS / escopo', definition: 'Isolamento de dados por organização: cada papel vê apenas a própria carteira.' },
          { term: 'Trilha de Auditoria', definition: 'Registro que não pode ser apagado de ações críticas, mostrando antes e depois.' },
          { term: 'Fila de eventos (Outbox)', definition: 'Fila de avisos enviados pelo sistema para integrações externas.' },
          { term: 'Asaas', definition: 'Plataforma de pagamentos usada para gerar links de Pix, boleto e cartão.' },
          { term: 'Direito de Uso', definition: 'Licença individual atribuída a uma pessoa no sistema.' },
          { term: 'Expiração de Sessão', definition: 'Encerramento automático do login após 30 minutos de inatividade ou 8 horas contínuas de uso.' },
        ],
      },
    ],
  },
];
