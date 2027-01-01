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
    title: 'Simulador de Sinal & Processador XEQMATE (/painel/simulador)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Acesso exclusivo do SUPORTE pelo menu "Simulador de Sinal", em 4 abas: "Receptor & Controle XEQMATE", "Equipamentos", "Mapa" e "Sandbox de Cenários".',
          'Abaixo das abas, o card "Acessos do Perfil Processador (XEQMATE)" permite criar usuários PROCESSADOR (senha mín. 12 caracteres) para o portal isolado /painel/processador, onde o parceiro consulta itens sem PII e alterna o sinal manualmente.',
        ],
      },
      {
        type: 'defgrid',
        items: [
          { term: 'Receptor & Controle XEQMATE', definition: 'Comandos "Liberar Sinal" / "Simular Corte" e feed de sinais gravados no outbox.' },
          { term: 'Fluxo 1ª Licença → Processador', definition: 'Arquitetura híbrida Push + Pull: ao confirmar pagamento + check-in GPS, quitar fechamento ou bloquear conta/integrador, o CRM grava o sinal assinado no outbox e expõe o endpoint de verificação com TTL. Parcela de comodato vencida e status DESATIVADO cortam o sinal em modo fail-closed.' },
          { term: 'Equipamentos', definition: 'Consulta e filtra aparelhos instalados, enviando qualquer S/N direto ao sandbox.' },
          { term: 'Mapa', definition: 'Visualiza os pins por GPS ou CEP (com cache) e abre o resumo do equipamento.' },
          { term: 'Sandbox de Cenários', definition: 'Simula cenários e grava o sinal assinado no outbox para validação do endpoint TTL.' },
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
          { term: 'Reporte de Erro & Sessão', definition: 'O botão "Reportar erro" no topo do painel envia descrição e rota sem imagem (gera protocolo com correlation ID). Sessões expiram após 30 min de inatividade ou 8 h de uso contínuo.' },
        ],
      },
    ],
  },
];
