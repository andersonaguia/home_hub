# Padrões de engenharia do `home_hub`

Regras para escrever código neste repositório. A visão geral e o roteiro estão em
[`../../PLANO.md`](../../PLANO.md).

| Marcador          | Significado                                                                        |
| ----------------- | ---------------------------------------------------------------------------------- |
| **[Obrigatório]** | A arquitetura depende disso. Quando possível, o `npm run verify` barra a violação. |
| **[Padrão]**      | Siga por padrão; desvie só com justificativa registrada no código ou no commit.    |
| **[Não fazer]**   | Prática conhecida que não deve entrar.                                             |

## 1. Estrutura

Cada pasta em `src/` é um **contexto**; cada contexto tem até quatro camadas.

```
src/<contexto>/
├── domain/            entidades, objetos de valor, erros e eventos de domínio
├── application/       casos de uso + ports/ (contratos)
├── infrastructure/    implementações dos contratos
├── presentation/      controllers HTTP, handlers do bot
├── testing/           dublês em memória dos contratos deste contexto
└── <contexto>.module.ts
```

- **[Obrigatório]** `domain` não importa outra camada, pacote externo nem módulo do Node.
- **[Obrigatório]** `application` não importa `infrastructure`, `presentation` nem framework
  (NestJS, Drizzle, cliente de banco, SDK de canal, MQTT).
- **[Obrigatório]** `presentation` não importa `infrastructure`.
- **[Obrigatório]** Um contexto não importa outro; o que é comum fica em `shared`, e a
  conversa entre contextos acontece por eventos de domínio. Só o arquivo `.module.ts` pode
  importar o módulo de outro contexto.
- **[Obrigatório]** Código de produção não importa de `testing/`.
- **[Padrão]** Um contexto ou camada só é criado quando a fase em andamento precisa dele.

Essas regras estão em `.dependency-cruiser.cjs`.

## 2. Contratos (portas) e injeção

- **[Obrigatório]** Todo contrato é uma **classe abstrata** em `application/ports/`. Ela é ao
  mesmo tempo o tipo e o token de injeção: `{ provide: Clock, useClass: SystemClock }`.
- **[Padrão]** `Symbol` como token só para o que não tem classe: uma coleção
  (`HEALTH_PROBES`), a configuração ou um objeto de biblioteca externa (`LIBSQL_CLIENT`).
- **[Obrigatório]** Casos de uso são classes puras, sem `@Injectable()`. O `.module.ts` do
  contexto os instancia com `useFactory`, listando as dependências.
- **[Não fazer]** Módulo global que exponha repositórios. Global é só `SharedModule`
  (configuração, banco, relógio).

## 3. Casos de uso

```ts
type RegisterDeviceRequest = { hardwareId: string; model: string };
type RegisterDeviceResponse = { device: Device };

export class RegisterDevice {
  constructor(
    private readonly devices: DevicesRepository,
    private readonly clock: Clock,
  ) {}

  async execute(props: RegisterDeviceRequest): Promise<RegisterDeviceResponse> {
    // 1. carregar   2. validar (erro imediato)   3. agir no domínio
    // 4. persistir  5. devolver objeto nomeado
  }
}
```

- **[Obrigatório]** Arquivo `<verbo>-<entidade>.ts`, classe `VerboEntidade`, sem sufixo
  (`RegisterDevice`, `CheckHealth`). Um método público: `execute`.
- **[Obrigatório]** Tipos `Request`/`Response` locais ao arquivo. O caso de uso não conhece
  DTO HTTP, payload MQTT nem mensagem do Telegram.
- **[Padrão]** Resposta em objeto nomeado (`{ device }`), para crescer sem quebrar quem chama.
- **[Padrão]** Validações em sequência, uma condição por `throw`, sem `else`; da mais barata
  para a mais cara (existência → acesso → configuração → regra de domínio).
- **[Padrão]** Idempotência: se o estado pedido já é o atual, devolver sem erro e sem escrita.
- **[Padrão]** Regra que pertence a uma entidade fica **na entidade** (transições de estado,
  política de retry, debounce). O caso de uso orquestra. Cadastro simples pode ser só
  carregar, alterar e salvar.
- **[Não fazer]** Caso de uso com centenas de linhas. Quando crescer, a regra está no lugar
  errado ou há dois casos de uso em um.

## 4. Domínio

- **[Padrão]** Identificadores gerados na aplicação, nunca pelo banco.
- **[Obrigatório]** Erro de negócio estende `DomainError`, com `code` estável (prefixado pelo
  contexto: `IDENTITY_USER_NOT_FOUND`) e `category` (`not_found`, `conflict`, `invalid`,
  `forbidden`). Nome descreve o estado, sem sufixo `Error`: `UserNotFound`.
- **[Obrigatório]** A borda traduz a categoria: no HTTP, `DomainErrorFilter` a converte em
  status (404, 409, 422, 403) e devolve `{ code, message }`.
- **[Não fazer]** Erro de domínio estendendo `HttpException`. Os erros também saem por MQTT
  e pelo Telegram; cada borda traduz o `code` para o seu formato.
- **[Padrão]** Enumerações como união de textos (`'pending' | 'sent'`), gravadas como texto.

## 5. Persistência

- **[Obrigatório]** Contrato `<Entidades>Repository` (plural) na aplicação; implementações
  `Drizzle<Entidades>Repository` e `InMemory<Entidades>Repository`.
- **[Obrigatório]** Tabelas em `infrastructure/**/<nome>.schema.ts`; um mapper converte
  linha ↔ entidade. O domínio não conhece o schema.
- **[Obrigatório]** Toda mudança de schema entra por migration (`npm run db:generate`).
- **[Obrigatório]** Reservar um item de fila (notificação, comando) é um `UPDATE`
  condicional que confere o estado anterior; nunca ler, decidir e depois gravar.
- **[Obrigatório]** Todo estado intermediário de fila (`sending`, `sent` aguardando
  confirmação) tem retomada por tempo limite, para nada ficar preso após uma queda.

## 6. Integrações externas

Vale para Telegram, `onvif_server`, eWeLink e qualquer serviço fora do processo.

- **[Obrigatório]** Contrato na aplicação; o caso de uso nunca importa o SDK.
- **[Obrigatório]** Tempo limite explícito em toda chamada de rede.
- **[Obrigatório]** A implementação traduz falha de rede e resposta inesperada em erro de
  domínio, distinguindo falha temporária (tentar de novo) de permanente.
- **[Padrão]** Uma variável de ambiente desliga a integração (`DISABLE_<SISTEMA>`); a
  implementação desligada é escolhida no `.module.ts`, e o restante do código não conhece a flag.
- **[Não fazer]** Desativar a validação de certificado TLS.
- **[Obrigatório]** O que um contexto precisa de outro passa por um contrato em
  `shared/application/ports` (ex.: `UserContactDirectory`, implementado por `identity` e
  consumido por `notification`).
- **[Padrão]** Comandos de chat (`/start`) são registrados pelo contrato `ChatCommands`; quem
  trata o comando não conhece o Telegram.

## 7. API HTTP e documentação

- **[Obrigatório]** Entrada e saída de cada endpoint são esquemas **Zod** em
  `presentation/<recurso>.schema.ts`. O mesmo esquema valida a requisição
  (`@Body({ schema })`, `@Query({ schema })`, `@Param('id', { schema })`) e gera a
  documentação; o tipo TypeScript sai de `z.infer`.
- **[Obrigatório]** Esquemas ficam na apresentação. Casos de uso não os importam: o
  controller converte o dado validado no `Request` do caso de uso.
- **[Padrão]** Em cada rota: `@ApiOperation({ summary })` e a resposta de sucesso com
  `standardSchema`. `.describe()` e `.meta({ example })` no esquema quando ajudarem quem
  testa pelo navegador. Erros 4xx ficam cobertos pelos testes, não pela documentação.
- **[Padrão]** Um `@ApiTags` por controller, com o nome do contexto em português.
- **[Não fazer]** Arquivo de documentação separado do esquema, ou `swagger.json` versionado
  no repositório: seriam cópias do contrato que podem divergir.
- **[Obrigatório]** O Swagger (`/docs`, `/docs/json`) só é montado fora de produção. Essas
  rotas não passam por guards.

## 8. Testes

| Arquivo                                           | Nível         | Regra                                                       |
| ------------------------------------------------- | ------------- | ----------------------------------------------------------- |
| `<arquivo>.spec.ts`                               | Unidade       | **[Obrigatório]** um por caso de uso e por regra de domínio |
| `<arquivo>.int-spec.ts`                           | Integração    | **[Obrigatório]** um por repositório e adaptador real       |
| `test/e2e/<recurso>/<ação>-<recurso>.e2e-spec.ts` | Ponta a ponta | **[Obrigatório]** um por endpoint HTTP                      |

- **[Obrigatório]** Caso de uso testado com `new`, usando dublês em memória de `testing/`;
  sem módulo de teste do NestJS.
- **[Obrigatório]** Asserção por **estado resultante** (o que ficou no dublê) e por **tipo de
  erro**. Sem spies nem verificação de chamadas internas.
- **[Obrigatório]** Dublê e implementação real do mesmo contrato passam pela **mesma suíte de
  contrato**, para o dublê não divergir do comportamento real.
- **[Padrão]** Pré-condição rica é montada com os próprios casos de uso de criação, não com
  entidades montadas à mão.
- **[Padrão]** Tempo sempre pelo `FakeClock`; nenhum teste depende da hora real.
- **[Obrigatório]** Toda asserção assíncrona com `await` (o lint barra promessa solta).
- **[Obrigatório]** Testes automáticos não tocam Turso, Telegram nem dispositivos reais.
- **[Obrigatório]** Cada endpoint HTTP tem o próprio arquivo E2E, com o nome do caso de uso
  (`test/e2e/users/create-user.e2e-spec.ts`) e `describe('Create User (e2e)')`. O arquivo
  exercita essa rota: sucesso, autenticação, corpo inválido e cada erro de negócio. Preparação
  compartilhada fica em `test/support/`.
- **[Obrigatório]** Título de `it` em inglês, começando por `should be able to …` (o que é
  permitido ou esperado) ou `should not be able to …` (o que é barrado ou falha). Vale para
  todos os níveis de teste, sem exceção.
- **[Padrão]** Título de `describe` em inglês, com o nome do que é testado em palavras
  separadas: `Create User`, `Users Repository Contract`.

## 9. Nomes

| Elemento          | Padrão                                | Exemplo                                  |
| ----------------- | ------------------------------------- | ---------------------------------------- |
| Arquivos          | kebab-case                            | `register-device.ts`                     |
| Contrato          | substantivo, classe abstrata          | `Clock`, `NotificationChannel`           |
| Implementação     | `<Tecnologia><Contrato>`              | `SystemClock`, `TelegramChannel`         |
| Dublê             | `InMemory…` ou `Fake…`                | `InMemoryDevicesRepository`, `FakeClock` |
| Controller        | `<Recurso>Controller`, um por recurso | `DevicesController`                      |
| Evento de domínio | passado, com ponto                    | `device.registered`                      |
| Booleanos         | `is…`, `has…`, `can…`                 | `canControl`                             |

Nomes seguem a linguagem do negócio, não a implementação. Código, identificadores e commits
em inglês; documentação em português.

- **[Não fazer]** Comentários no código. O que o nome não explica vai para esta documentação
  (seção 11) ou para o nome de um teste. Exceções: diretivas de ferramenta
  (`@ts-expect-error`, `oxlint-disable`, `@type` em arquivos `.cjs`).
- **[Obrigatório]** Identificadores são UUID v7 (`IdGenerator`): padrão, únicos sem consultar o
  banco e ordenáveis pelo momento de criação, o que mantém os índices compactos.

## 10. Antes de concluir uma mudança

1. `npm run verify` passa.
2. Cada caso de uso novo tem `.spec.ts`; cada repositório ou adaptador novo tem `.int-spec.ts`.
3. Tabela nova entrou por migration.
4. O `PLANO.md` reflete o estado da fase.

## 11. Contratos e decisões que o código não explica sozinho

Como o código não tem comentários, o que não é evidente pelos nomes fica registrado aqui.

### Shared

- **Portas são classes abstratas** porque servem de contrato e de token de injeção ao mesmo
  tempo. Coleções (`HEALTH_PROBES`, `NOTIFICATION_CHANNELS`) usam `Symbol`, pois uma lista não
  tem classe.
- **`AggregateRoot.pullDomainEvents()`** devolve os eventos pendentes e esvazia a lista.
  `restore(...)` reconstrói um agregado persistido sem validar nem gerar eventos.
- **`DomainError.category`** é independente de protocolo; cada borda traduz (HTTP: 404, 409,
  422, 403).
- **Configuração** é validada antes de subir o Nest, para falhar cedo; a mensagem de erro cita
  só os nomes das variáveis, nunca os valores. `parseDatabaseEnv` existe para scripts que não
  sobem a aplicação. `telegram.botToken` é `undefined` com `DISABLE_TELEGRAM=true`.
- **`TokenAdminAuthenticator`** compara o token em tempo constante.
- **`configureApp`** é chamado pelo `main.ts` e pelos testes ponta a ponta, para que os dois
  tenham o mesmo comportamento HTTP.
- **Swagger** só é publicado fora de produção. Datas usam `z.string().meta({ format:
'date-time' })`: `z.iso.datetime()` publicaria uma expressão regular enorme no documento.
- **`/health`** registra o motivo da falha no log e não o expõe na resposta.
- **`TelegramPolling`** não aguarda `bot.start()`, que só resolve quando o bot para.
- **`ChatCommands`**: o handler recebe o contexto e devolve o texto da resposta. `address` é o
  `chat_id`; `isPrivate` é `false` em grupos, que trazem o nome em `chatTitle`. Com o Telegram desligado, os comandos não chegam.
- **`UserContactDirectory.findContacts`** devolve `null` para usuário inexistente ou desativado
  e lista vazia para usuário sem canal.

### Identity

- **Vínculo de canal:** o `/start` gera um `LinkRequest` com código de 6 caracteres, válido por
  15 minutos. Um novo pedido da mesma conta substitui o anterior. O código é comparado sem
  diferenciar maiúsculas nem espaços nas pontas e é consumido na confirmação.
- **Grupos:** o `/start` em um grupo gera o código para o grupo inteiro (o `chat_id` do grupo é
  o endereço; o título do grupo identifica o pedido). O grupo é vinculado a um usuário criado
  para representá-lo, como "Casa". O código fica visível a todos no grupo, mas só vale com a
  confirmação de um administrador.
- **Alfabeto do código** exclui caracteres que se confundem ao ler ou ditar (0/O, 1/I/L).
- **Uma conta de canal pertence a no máximo um usuário** (índice único em `user_channels`).
  Vincular de novo a mesma conta ao mesmo usuário não tem efeito.
- **`UsersRepository.save`** cria ou atualiza o usuário e seus canais; `list` devolve do mais
  antigo para o mais novo. Repositórios devolvem cópias independentes.

### Notification

- **`NotificationChannel.send` nunca rejeita:** toda falha volta como `DeliveryResult`.
  `temporary_failure` vale repetir (rede, tempo limite, 429, 5xx); `permanent_failure` não
  (conversa inexistente, bot bloqueado, texto inválido).
- **`NotificationText`** limita a 4000 caracteres, abaixo do limite do Telegram (4096).
- **`LoggingChannel`** substitui um canal desligado: registra a mensagem no log e a dá como
  entregue.
- **`TelegramChannel`** converte o `AbortSignal` nativo para o tipo do grammY, que declara um
  polyfill compatível.

### Testes

- **Suítes de contrato** (`*.contract.ts`) rodam contra o dublê e contra a implementação real.
- **`createTestApp`** sobe a aplicação completa com banco libSQL temporário e migrations
  aplicadas; o Telegram é trocado por dublês e nenhum teste toca a rede.
- **`telegram-channel.int-spec.ts`** usa o cliente real do grammY com as chamadas HTTP
  interceptadas.
