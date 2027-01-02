/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'domain-purity-violation',
      comment:
        'R-05: o domínio puro não importa frameworks, UI, servidor nem infraestrutura externa.',
      severity: 'error',
      from: { path: '^src/modules/.*/domain/' },
      to: {
        path: '(node_modules/react|node_modules/@prisma|node_modules/next|src/modules/.*/components|src/modules/.*/server|src/lib)',
      },
    },
    {
      name: 'ui-direct-database-violation',
      comment:
        'R-04: componentes de UI não importam repositórios, transações ou o cliente do banco.',
      severity: 'error',
      from: { path: '^src/(app|modules/.*/components|design-system)/' },
      to: {
        path: '(src/modules/.*/server/.*-repository|src/lib/prisma|node_modules/@prisma)',
      },
    },
    {
      name: 'ui-no-crypto-import',
      comment:
        'R-31: componentes client/design-system não importam helpers de criptografia do servidor.',
      severity: 'error',
      from: { path: '^src/(modules/.*/components|design-system)/' },
      to: { path: 'src/lib/encrypt' },
    },
    {
      name: 'server-no-ui-import',
      comment:
        'APIs, RBAC e repositórios não dependem de componentes de UI.',
      severity: 'error',
      from: { path: '^src/(server|modules/.*/server)/' },
      to: { path: '(src/design-system|src/modules/.*/components)' },
    },
    {
      name: 'no-circular-dependencies',
      comment: 'Proibição absoluta de ciclos de dependência.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    reporterOptions: {
      text: { highlightFocused: true },
    },
  },
};
