/**
 * Regra de dependência da Clean Architecture, verificada por ferramenta.
 *   presentation ─┐
 *   infrastructure ┴─> application ─> domain
 * Contextos (pastas em src/) só conversam entre si através de `shared`.
 */
const FRAMEWORKS =
  'node_modules/(@nestjs|drizzle-orm|@libsql|express|grammy|mqtt|rxjs|reflect-metadata)';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'domain-is-pure',
      comment:
        'O domínio não depende de nenhuma outra camada nem de pacotes externos.',
      severity: 'error',
      from: { path: '^src/[^/]+/domain/' },
      to: {
        path: '^src/[^/]+/(application|infrastructure|presentation)/|node_modules/',
      },
    },
    {
      name: 'domain-no-node-builtins',
      comment: 'O domínio não usa módulos nativos do Node.',
      severity: 'error',
      from: { path: '^src/[^/]+/domain/' },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'application-no-outer-layers',
      comment: 'Casos de uso não conhecem infraestrutura nem apresentação.',
      severity: 'error',
      from: { path: '^src/[^/]+/application/' },
      to: { path: '^src/[^/]+/(infrastructure|presentation)/' },
    },
    {
      name: 'application-no-frameworks',
      comment:
        'Casos de uso não importam NestJS, ORM, cliente de banco nem SDK de canal.',
      severity: 'error',
      from: { path: '^src/[^/]+/application/' },
      to: { path: FRAMEWORKS },
    },
    {
      name: 'presentation-not-infrastructure',
      comment: 'Controllers falam com casos de uso, não com a infraestrutura.',
      severity: 'error',
      from: { path: '^src/[^/]+/presentation/' },
      to: { path: '^src/[^/]+/infrastructure/' },
    },
    {
      name: 'no-cross-context-imports',
      comment:
        'Um contexto não importa outro diretamente; a comunicação passa por `shared`.',
      severity: 'error',
      from: { path: '^src/([^/]+)/', pathNot: '\\.module\\.ts$' },
      to: { path: '^src/[^/]+/', pathNot: '^src/(shared|$1)/' },
    },
    {
      name: 'no-test-doubles-in-production',
      comment: 'Dublês de teste (pastas testing/) só são usados por testes.',
      severity: 'error',
      from: { pathNot: '/testing/' },
      to: { path: '/testing/' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '\\.(spec|int-spec|e2e-spec)\\.ts$' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
};
