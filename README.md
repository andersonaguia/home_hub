# home_hub

Hub do ecossistema residencial: recebe eventos dos dispositivos, aplica regras e
notifica os usuários. O plano completo está em [`../PLANO.md`](../PLANO.md).

**Estado atual: Fase 1 (Telegram, texto).** Cadastro de usuários, vínculo com o Telegram
pelo comando `/start` e envio direto de mensagens.

Com o hub rodando em desenvolvimento, a documentação interativa (Swagger) fica em
<http://localhost:3000/docs>. Em produção ela é desligada.

## Requisitos

- Node.js 22 ou superior
- Um banco no [Turso](https://turso.tech)
- Docker (opcional, para subir a pilha com o broker MQTT)

## Configuração

```bash
cp .env.example .env
```

Preencha no `.env`:

| Variável                                 | O que é                                                                                                          |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Banco **dedicado** ao hub. Não aponte para o banco de outra aplicação: as migrations criam tabelas como `users`. |
| `ADMIN_TOKEN`                            | Credencial das rotas de administração, com 24 caracteres ou mais (`openssl rand -hex 24`).                       |
| `TELEGRAM_BOT_TOKEN`                     | Token do bot criado no @BotFather.                                                                               |
| `DISABLE_TELEGRAM`                       | `true` para rodar sem Telegram; as mensagens vão para o log.                                                     |

Para rodar sem o Turso, use um arquivo local: `TURSO_DATABASE_URL=file:./data/dev.db`
(crie a pasta `data/` antes) e deixe o token do banco vazio.

Depois de configurar, crie as tabelas com `npm run db:migrate`.

## Primeiro uso: vincular seu Telegram

Com o hub rodando, abra <http://localhost:3000/docs>, clique em **Authorize** e informe o
`ADMIN_TOKEN`. Depois:

1. `POST /v1/users` — cadastre-se (`role: admin`) e guarde o `id` devolvido.
2. No Telegram, envie `/start` ao seu bot. Ele responde com um código de 6 caracteres.
3. `POST /v1/users/{id}/channels/confirm` — informe o código.
4. `POST /v1/notifications` — envie um texto para o seu `id`. A mensagem chega no Telegram.

### Notificar um grupo

Para várias pessoas verem a mesma notificação:

1. `POST /v1/users` — crie um usuário que represente o grupo, por exemplo `Casa`.
2. No Telegram, adicione o bot ao grupo e envie `/start` no grupo.
3. `POST /v1/users/{id}/channels/confirm` — informe o código, com o `id` do usuário `Casa`.

Se o Telegram converter o grupo em supergrupo (acontece ao mudar certas configurações), o
identificador do grupo muda: envie `/start` de novo e confirme o código novo.

## Comandos

| Comando                        | O que faz                                                     |
| ------------------------------ | ------------------------------------------------------------- |
| `npm run start:dev`            | Sobe o hub recarregando a cada alteração                      |
| `npm run verify`               | Formatação, lint, arquitetura, tipos, todos os testes e build |
| `npm test`                     | Testes de unidade                                             |
| `npm run test:int`             | Testes de integração (libSQL em arquivo temporário)           |
| `npm run test:e2e`             | Testes ponta a ponta via HTTP                                 |
| `npm run lint:arch`            | Confere a regra de dependência entre camadas                  |
| `npm run db:generate`          | Gera a migration a partir dos schemas                         |
| `npm run db:migrate`           | Aplica as migrations no banco configurado                     |
| `docker compose up -d --build` | Sobe o hub e o Mosquitto                                      |

`npm run verify` também roda automaticamente antes de cada `git push`.

## Arquitetura

Cada pasta em `src/` é um contexto, dividido em quatro camadas:

```
src/<contexto>/
├── domain/          regras de negócio puras (sem framework, sem pacotes externos)
├── application/     casos de uso e portas (interfaces)
├── infrastructure/  implementações das portas (banco, MQTT, Telegram…)
├── presentation/    controllers HTTP
└── <contexto>.module.ts   liga portas e implementações
```

As dependências apontam sempre para dentro: `presentation` e `infrastructure`
dependem de `application`, que depende de `domain`. Contextos só se enxergam
através de `shared`. Essas regras estão em `.dependency-cruiser.cjs` e quebram
o `verify` quando violadas.

As convenções de código (contratos, casos de uso, testes, nomes) estão em
[`docs/padroes.md`](docs/padroes.md).

## Testes

| Arquivo                                           | Nível         | Usa                                                          |
| ------------------------------------------------- | ------------- | ------------------------------------------------------------ |
| `*.spec.ts`                                       | Unidade       | Nada externo                                                 |
| `*.int-spec.ts`                                   | Integração    | libSQL em arquivo temporário                                 |
| `test/e2e/<recurso>/<ação>-<recurso>.e2e-spec.ts` | Ponta a ponta | Aplicação Nest completa + Supertest, um arquivo por endpoint |

Os testes automáticos nunca tocam o Turso.
