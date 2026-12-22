import type { AcademySection } from '../types';

export const SUPORTE_PLATAFORMA_SECTIONS: readonly AcademySection[] = [
  {
    id: 'integracoes',
    title: 'Integrações externas — fila outbox (/painel/integracoes)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Somente leitura: lista eventos enviados a sistemas externos (CRM Omni, Martes, MKT, Lux e XEQMATE), com data/hora, tipo, destino, status e tentativas.',
          'A XEQMATE está com simulador ativo; os demais destinos aguardam contratos, endpoints e credenciais.',
        ],
      },
    ],
  },
  {
    id: 'simulador',
    title: 'Conector lógico & simulador XEQMATE (/painel/simulador)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Acesso exclusivo do SUPORTE em 4 abas: "Receptor & Controle XEQMATE", "Equipamentos", "Mapa" e "Sandbox de Cenários".',
        ],
      },
      {
        type: 'defgrid',
        items: [
          { term: 'Receptor & Controle XEQMATE', definition: 'Comandos "Liberar Sinal" / "Simular Corte" e feed de sinais gravados no outbox.' },
          { term: 'Equipamentos', definition: 'Consulta e filtra aparelhos instalados, enviando qualquer S/N direto ao sandbox.' },
          { term: 'Mapa', definition: 'Visualiza os pins por GPS ou CEP (com cache) e abre o resumo do equipamento.' },
          { term: 'Sandbox de Cenários', definition: 'Simula cenários 1–9 e grava o sinal assinado no outbox para validação do endpoint TTL.' },
        ],
      },
    ],
  },
  {
    id: 'auditoria',
    title: 'Trilha de auditoria & jurídico (/painel/auditoria)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'A antiga rota de compliance foi consolidada em /painel/auditoria com 4 abas.',
        ],
      },
      {
        type: 'defgrid',
        items: [
          { term: 'Eventos do sistema', definition: 'Histórico imutável de ações críticas (UTC, correlation ID e antes → depois).' },
          { term: 'Situação e histórico de aceites', definition: 'Aceites eletrônicos por perfil com contador de pendentes.' },
          { term: 'Eventos Asaas', definition: 'Filtre divergências, falhas de verificação, erros, ignorados e processados.' },
          { term: 'Jurídico e Menores', definition: 'Versões legais (Rascunho → Pendente jurídico → Vigente) e vínculos de responsáveis legais (Registrar, Verificar, Revogar).' },
        ],
      },
    ],
  },
];
