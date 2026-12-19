export interface PrivacySection {
  readonly heading: string;
  readonly body: string;
}

export const PRIVACY_SECTIONS: readonly PrivacySection[] = [
  {
    heading: '1. Nossos dois papéis na LGPD e cadeia técnica',
    body: 'A KHROMA é controladora dos dados de usuários parceiros (login, perfil, sessões e auditoria), representantes legais de PJ parceira, visitantes e leads. Quanto aos clientes finais dos integradores, o único controlador é o Integrador; a KHROMA atua como operadora e a BE SMART LTDA (Omni Sistemas, CNPJ 55.405.487/0001-84) atua como suboperadora técnica de software e infraestrutura.',
  },
  {
    heading: '2. Acesso aos dados do consumidor final',
    body: 'Os dados cadastrais, de contato e geolocalização de instalação (ContractItem) são acessados pelo Integrador e seus funcionários, pelo Gestor da carteira (suboperador vinculado por autorização expressa do Controlador; Coordenador não possui conta:read no RBAC atual) e pelo SUPORTE da KHROMA. Leituras sensíveis são registradas em AuditLog, sem CPF em claro. É vedado inserir imagem, vídeo, áudio, biometria ou dados de saúde em campos livres ou anexos.',
  },
  {
    heading: '3. Compartilhamento e transferência internacional',
    body: 'Compartilhamos dados apenas com a desenvolvedora BE SMART LTDA (Omni Sistemas), subcontratados de infraestrutura (hospedagem Vercel, banco Neon e provedor de e-mail), o Asaas (controlador independente de pagamentos) e autoridades mediante exigência legal. Transferências internacionais observam o art. 33 da LGPD e a Resolução CD/ANPD nº 19/2024.',
  },
  {
    heading: '4. Prazos de retenção segregados',
    body: 'Logs técnicos e registros de acesso (AuditLog, sessões, tentativas de login) são retidos por 12 meses (mínimo legal de 6 meses — Marco Civil, art. 15). Registros cadastrais, contratuais e provas de aceite são mantidos pela vigência + 5 anos (prazo prescricional civil/consumo), e documentos fiscais por 5 anos (CTN). Dados de clientes finais são devolvidos ou eliminados em até 30 dias pós-término (backups até 90 dias).',
  },
  {
    heading: '5. Direitos do titular e incidentes',
    body: 'Pedidos de titulares (LGPD, art. 18) têm resposta completa em até 15 dias (art. 19, II); pedidos de clientes finais recebidos pela KHROMA são encaminhados ao Integrador em até 3 dias úteis. Em incidentes relevantes, operadores/suboperadores comunicam ao controlador em 24h–48h da ciência, e o controlador avalia e comunica à ANPD e aos titulares no prazo regulatório aplicável (Res. CD/ANPD nº 15/2024, regra geral 3 dias úteis).',
  },
  {
    heading: '6. Segurança',
    body: 'Aplicamos HTTPS/TLS, hash de senha argon2id, MFA, RBAC no servidor, isolamento RLS no banco de dados (inclusive em tabelas de compliance), trilha AuditLog append-only e criptografia AES-256-GCM em nível de campo para organizações, vínculos de menores e novos cadastros de contas consumidoras (com migração progressiva do legado).',
  },
] as const;
