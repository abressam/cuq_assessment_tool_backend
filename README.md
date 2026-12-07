<h1 align="center">CUQ Assessment Tool Backend</h1>

<p align="center">
  REST API for managing chatbot usability studies and collecting CUQ assessments.
</p>

## English

### Project overview

The CUQ Assessment Tool Backend supports researchers who need to evaluate
externally hosted chatbots using the Chatbot Usability Questionnaire (CUQ).
It manages researcher accounts, chatbot references, studies, participant
consent, CUQ responses, study results, and data exports. The chatbots themselves
are not hosted by this application; a study stores their names and external
URLs.

The backend is built with NestJS and TypeScript. It uses PostgreSQL through
Sequelize and exposes a REST API documented with Swagger/OpenAPI.
This repository contains the backend; a participant or researcher frontend is
not included.

### Main workflow

1. A researcher registers and signs in to receive access and refresh tokens.
2. The researcher creates a study with its objective, consent term, language,
   design, and selected chatbot or chatbots.
3. The API returns a share path for participants.
4. A participant opens the public study, accepts the consent term, and provides
   the requested demographic categories when collection is enabled.
5. The participant evaluates each external chatbot and submits all 16 CUQ
   answers. Comparative studies assign chatbot orders from all possible
   permutations and require the participant to follow the assigned order.
6. The API calculates a score from 0 to 100 for each chatbot assessment.
   Questions and response labels are available in English and Brazilian
   Portuguese; CUQ items can also be randomized per questionnaire.
7. Researchers retrieve chart-ready aggregate results and export assessment
   data as CSV or JSON.

Participant access uses an anonymous token. The database stores its hash rather
than the token itself. Results and exports are restricted to the researcher who
owns the study. Exports use pseudonymous participant codes and do not include
participant tokens or consent text.

### Features and current scope

- Researcher registration, login, access-token authentication, and refresh-token
  rotation. Registration requires an account holder aged 18 or older; newly
  registered users are not administrators.
- Administrator-only chatbot catalog creation, editing, and deletion. Chatbot
  records contain external URLs, not hosted chatbot integrations.
- Public registration does not grant administrator privileges; new users are
  created as researchers.
- Simple studies with one chatbot and comparative studies with two or three
  chatbots.
- Public study share paths, required consent, and optional age-group and prior
  chatbot-experience collection.
- Counterbalanced chatbot order using all permutations: two sequences for two
  chatbots or six sequences for three chatbots.
- CUQ questionnaire and response labels in English and Brazilian Portuguese,
  optional question randomization, one assessment per participant/chatbot, and
  ordered progression.
- Aggregate study results including response counts, mean, median, sample
  standard deviation, 95% Student t confidence intervals, score distributions,
  and per-question statistics. Demographic totals are returned only when the
  study collects demographics.
- CSV exports with one row per participant/chatbot assessment; JSON exports
  include both the aggregate report and assessment-level responses.

### API overview

The API uses a global URL prefix derived from the package name:
`/cuq_assessment_tool_backend`. With the default local port, the base URL is
`http://localhost:3000/cuq_assessment_tool_backend`.

| Area | Routes | Access |
| --- | --- | --- |
| Sessions | `POST /session/register`, `POST /session/login`, `POST /session/refresh`, `POST /session/forgot-password`, `POST /session/reset-password` | Public |
| User profile | `GET /user/info`, `PUT /user/alter`, `DELETE /user/remove` | Bearer access token |
| Chatbot catalog | `GET /chatbot`, `GET /chatbot/:id` | Bearer access token |
| Chatbot administration | `POST /chatbot`, `PUT /chatbot/:id`, `DELETE /chatbot/:id` | Administrator access token |
| Studies | `GET /study`, `GET /study/:id`, `POST /study`, `PUT /study/:id`, `DELETE /study/:id` | Bearer access token; study owner |
| Results and exports | `GET /study/:id/results`, `GET /study/:id/export?format=csv` or `?format=json` | Bearer access token; study owner |
| Public study | `GET /public/studies/:shareToken`, `POST /public/studies/:shareToken/participants`, `GET /public/studies/:shareToken/participants/session` | Public; participant session required for progress |
| CUQ | `GET /public/studies/:shareToken/chatbots/:chatbotId/cuq`, `POST /public/studies/:shareToken/chatbots/:chatbotId/cuq` | Public route with `x-participant-token` header |

Protected endpoints use `Authorization: Bearer <access-token>`. Login returns
the access token in `jwt` and the refresh token in `refresh_token`. The refresh
endpoint expects the refresh token in the `refresh-token` header. Public
participant CUQ and progress endpoints expect the anonymous participant token
in the `x-participant-token` header.

The export endpoint defaults to CSV. Set `format=json` to receive JSON.

**Password reset.** `POST /session/forgot-password` takes `{ email, language }`
(`language` is `pt` or `en`, for the email) and always gives the same answer,
so it does not reveal which emails have accounts. If the account exists, it
emails a one-time link to `FRONTEND_URL/reset-password?token=…`, valid for 1
hour; a new request for the same account within a minute sends nothing.
Only a SHA-256 hash of the token is stored. `POST /session/reset-password`
takes `{ token, password }`, sets the new password, spends the token and signs
the user out of existing sessions.

### Project structure

```text
src/
├── app.module.ts                 # Root NestJS module, database and global auth guard
├── main.ts                       # HTTP bootstrap, validation, prefix, CORS and Swagger
├── types/
│   └── express.d.ts              # Express request type extensions
└── app/
    ├── configs/                  # Application and PostgreSQL configuration
    └── modules/
        ├── session/
        │   ├── controllers/      # Registration, login and token refresh routes
        │   ├── decorators/       # Public-route metadata
        │   ├── dtos/
        │   │   ├── requests/
        │   │   └── responses/
        │   ├── guards/           # JWT authentication guard
        │   ├── models/           # Stored refresh-token model
        │   ├── services/         # Authentication and credential logic
        │   └── utils/            # Password hashing and JWT helpers
        ├── user/
        │   ├── controllers/
        │   ├── dtos/
        │   │   ├── requests/
        │   │   ├── responses/
        │   │   └── validators/
        │   ├── models/
        │   └── services/
        └── study/
            ├── controllers/      # Study and chatbot catalog routes
            ├── cuq/
            │   ├── controllers/
            │   ├── dtos/
            │   │   ├── requests/
            │   │   └── responses/
            │   ├── models/       # CUQ assessment persistence
            │   └── services/     # Questionnaire, validation and scoring
            ├── dtos/
            │   ├── requests/
            │   └── responses/
            ├── guards/           # Administrator authorization
            ├── models/           # Study, chatbot and study-chatbot models
            ├── participants/
            │   ├── controllers/
            │   ├── dtos/
            │   │   ├── requests/
            │   │   └── responses/
            │   ├── models/       # Consent, anonymous session and demographics
            │   ├── services/     # Public study and counterbalancing logic
            │   └── participant.constants.ts
            ├── results/
            │   ├── dtos/
            │   │   └── responses/
            │   ├── study-results.controller.interface.ts
            │   ├── study-results.controller.ts
            │   ├── study-results.service.interface.ts
            │   └── study-results.service.ts
            ├── services/         # Study/chatbot logic and catalog seeding
            └── study.module.ts
test/
├── comparative-study.e2e-spec.ts
├── study-flow.e2e-spec.ts
├── study-results.e2e-spec.ts
├── study-validation.e2e-spec.ts
├── helpers/
│   └── study-e2e-context.ts     # In-memory providers shared by E2E suites
└── jest-e2e.json
```

Unit tests (`*.spec.ts`) are kept next to the source files they cover. The
`test/` directory contains HTTP-level end-to-end tests and their shared
in-memory test context.

### Code organization pattern

The code follows NestJS module and dependency-injection conventions:

- **Controllers** map HTTP routes, document them with Swagger decorators, and
  delegate application work to services.
- **Services** implement business rules and coordinate Sequelize models.
- **Models** define PostgreSQL tables, fields, and relationships using
  `sequelize-typescript`.
- **Interfaces** are placed beside their implementations as
  `*.controller.interface.ts` and `*.service.interface.ts`.
- **Request DTOs** are stored in `dtos/requests/` and named
  `*-req.dto.ts`. They define and validate incoming payloads with
  `class-validator` and `class-transformer`.
- **Response DTOs** are stored in `dtos/responses/` and named
  `*-res.dto.ts`. They describe the API response shape and Swagger schemas.
- **Feature submodules** such as `study/cuq`, `study/participants`, and
  `study/results` keep related controllers, services, models, and DTOs together.
- **Unit test files** use the `*.spec.ts` suffix. **E2E test files** use
  `*.e2e-spec.ts`.

### Requirements and configuration

Install Node.js with npm and have a PostgreSQL server available. From the
repository root, create a `.env` file with the database credentials and JWT
secret:

```dotenv
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=replace-with-your-local-password
DB_NAME=cuq_assessment_tool
JWT_SECRET=replace-with-a-long-random-secret
# Password reset emails (optional locally)
FRONTEND_URL=http://localhost:3001
BREVO_API_KEY=
MAIL_FROM=
```

`PORT` and `DB_PORT` are optional; their defaults are `3000` and `5432`.
Password reset emails are sent through the [Brevo](https://www.brevo.com) HTTPS
API, because Render's free plan blocks SMTP. `BREVO_API_KEY` is an API key from
Brevo, `MAIL_FROM` a sender address verified in Brevo, and `FRONTEND_URL` the
address of the front end used in the link (default `http://localhost:3001`).
`MAIL_FROM_NAME` is optional (default `CUQ Lab`). Without `BREVO_API_KEY`, no
email is sent and the reset link is written to the server log, which is
enough for local development.
`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `JWT_SECRET` must be
configured. Keep real credentials out of version control.

Sequelize is configured with `autoLoadModels: true` and `synchronize: true`.
The application synchronizes the model schema at startup; this repository does
not currently provide database migrations. Back up production data and review
schema changes before deploying.
At startup, the chatbot catalog is filled with default external chatbot entries
if it contains fewer than ten records. Existing entries are preserved, and
seed URLs are checked to avoid adding the same defaults again on restart.

### Install and run

Run these commands from the repository root:

```bash
# Install dependencies
npm install

# Start in watch mode for local development
npm run start:dev
```

Other useful start commands:

```bash
# Start without watch mode
npm run start

# Start with the Node.js debugger
npm run start:debug

# Build and run the compiled application
npm run build
npm run start:prod
```

By default, the API listens on port `3000`. Set `PORT` to use another port.

### Swagger / OpenAPI

When the application is running locally, open:

```text
http://localhost:3000/cuq_assessment_tool_backend/swagger
```

The global prefix is based on the `name` in `package.json`; if that name or the
port changes, update the URL accordingly. Swagger documents request and
response DTOs, authentication, and route parameters. The application also
writes an OpenAPI document to `swagger.json` in its working directory at
startup.

### Tests and quality commands

```bash
# Unit tests
npm test -- --runInBand

# Watch unit tests
npm run test:watch

# End-to-end tests
npm run test:e2e -- --runInBand

# Unit-test coverage
npm run test:cov

# Lint source and tests
npm run lint

# Format source and tests
npm run format
```

Unit tests cover validation, CUQ scoring, participant/session behavior, and
result aggregation. E2E tests exercise the main study lifecycle, comparative
chatbot order, consent and validation errors, authorization, results, and
exports. The E2E suites use in-memory model providers and do not require a live
PostgreSQL database.

---

## Português

### Visão geral do projeto

O CUQ Assessment Tool Backend apoia pesquisadores que precisam avaliar
chatbots hospedados externamente usando o Chatbot Usability Questionnaire
(CUQ). Ele gerencia contas de pesquisadores, referências de chatbots, estudos,
consentimento dos participantes, respostas do CUQ, resultados e exportação de
dados. Os chatbots não são hospedados pela aplicação; cada estudo guarda o nome e a URL externa do chatbot.

O backend foi desenvolvido com NestJS e TypeScript. Ele usa PostgreSQL por meio do Sequelize e disponibiliza uma API REST documentada com Swagger/OpenAPI.
Este repositório contém o backend; não inclui uma interface para participantes
ou pesquisadores.

### Fluxo principal

1. O pesquisador se cadastra e faz login para receber tokens de acesso e de
   atualização.
2. O pesquisador cria um estudo com objetivo, termo de consentimento, idioma,
   desenho e chatbot(s) selecionado(s).
3. A API retorna um caminho compartilhável para os participantes.
4. O participante abre o estudo público, aceita o termo de consentimento e
   informa as categorias demográficas solicitadas quando a coleta está
   habilitada.
5. O participante avalia cada chatbot externo e envia as 16 respostas do CUQ.
   Estudos comparativos atribuem sequências com todas as permutações possíveis
   e exigem que o participante siga a ordem atribuída.
6. A API calcula um escore de 0 a 100 para cada avaliação do chatbot. As
   perguntas e opções de resposta estão disponíveis em inglês e português
   brasileiro; os itens do CUQ também podem ser apresentados em ordem aleatória.
7. O pesquisador consulta resultados agregados, prontos para gráficos, e
   exporta os dados em CSV ou JSON.

O acesso do participante usa um token anônimo. O banco armazena somente o hash
desse token. Resultados e exportações são restritos ao pesquisador proprietário do estudo. As exportações usam códigos pseudônimos e não incluem tokens dos
participantes nem o texto de consentimento.

### Funcionalidades e escopo atual

- Cadastro de pesquisadores, login, autenticação por token de acesso e rotação
  de token de atualização. O cadastro exige uma pessoa com 18 anos ou mais;
  usuários novos não são administradores.
- Criação, edição e exclusão do catálogo de chatbots somente por
  administradores. Os registros armazenam URLs externas, não integrações com
  chatbots hospedados.
- O cadastro público não concede privilégios administrativos; novos usuários
  são pesquisadores.
- Estudos simples com um chatbot e estudos comparativos com dois ou três
  chatbots.
- Caminhos públicos dos estudos, consentimento obrigatório e coleta opcional
  de faixa etária e experiência anterior com chatbots.
- Contrabalanceamento usando todas as permutações: duas sequências para dois
  chatbots ou seis sequências para três chatbots.
- Questionário e opções de resposta do CUQ em inglês e português brasileiro,
  randomização opcional dos itens, uma avaliação por participante/chatbot e
  progressão na ordem atribuída.
- Resultados agregados por estudo, incluindo quantidade de respostas, média,
  mediana, desvio-padrão amostral, intervalos de confiança t de Student de 95%,
  distribuição dos escores e estatísticas por pergunta. Totais demográficos
  são retornados somente quando o estudo coleta dados demográficos.
- Exportações CSV com uma linha por avaliação participante/chatbot; exportações
  JSON incluem o relatório agregado e as respostas por avaliação.

### Visão geral da API

A API usa um prefixo global derivado do nome do pacote:
`/cuq_assessment_tool_backend`. Com a porta local padrão, a URL base é
`http://localhost:3000/cuq_assessment_tool_backend`.

| Área | Rotas | Acesso |
| --- | --- | --- |
| Sessões | `POST /session/register`, `POST /session/login`, `POST /session/refresh`, `POST /session/forgot-password`, `POST /session/reset-password` | Públicas |
| Perfil do usuário | `GET /user/info`, `PUT /user/alter`, `DELETE /user/remove` | Token de acesso Bearer |
| Catálogo de chatbots | `GET /chatbot`, `GET /chatbot/:id` | Token de acesso Bearer |
| Administração de chatbots | `POST /chatbot`, `PUT /chatbot/:id`, `DELETE /chatbot/:id` | Token de administrador |
| Estudos | `GET /study`, `GET /study/:id`, `POST /study`, `PUT /study/:id`, `DELETE /study/:id` | Token Bearer; proprietário do estudo |
| Resultados e exportações | `GET /study/:id/results`, `GET /study/:id/export?format=csv` ou `?format=json` | Token Bearer; proprietário do estudo |
| Estudo público | `GET /public/studies/:shareToken`, `POST /public/studies/:shareToken/participants`, `GET /public/studies/:shareToken/participants/session` | Público; progresso exige sessão do participante |
| CUQ | `GET /public/studies/:shareToken/chatbots/:chatbotId/cuq`, `POST /public/studies/:shareToken/chatbots/:chatbotId/cuq` | Rota pública com o cabeçalho `x-participant-token` |

As rotas protegidas usam `Authorization: Bearer <access-token>`. O login
retorna o token de acesso em `jwt` e o token de atualização em `refresh_token`.
A rota de atualização espera o token no cabeçalho `refresh-token`. As rotas
públicas de CUQ e progresso esperam o token anônimo no cabeçalho
`x-participant-token`.

A exportação retorna CSV por padrão. Use `format=json` para receber JSON.

**Redefinição de senha.** `POST /session/forgot-password` recebe
`{ email, language }` (`language` é `pt` ou `en`, para o e-mail) e responde
sempre da mesma forma, sem revelar quais e-mails têm conta. Se a conta existir,
envia um link de uso único para `FRONTEND_URL/reset-password?token=…`, válido
por 1 hora; um novo pedido para a mesma conta em menos de um minuto não envia
nada. Só o hash SHA-256 do token é guardado. `POST /session/reset-password`
recebe `{ token, password }`, define a nova senha, invalida o token e encerra as
sessões existentes do usuário.

### Estrutura do projeto

```text
src/
├── app.module.ts                 # Módulo raiz, banco e guard global de autenticação
├── main.ts                       # Inicialização HTTP, validação, prefixo, CORS e Swagger
├── types/
│   └── express.d.ts              # Extensões dos tipos de requisição Express
└── app/
    ├── configs/                  # Configuração da aplicação e do PostgreSQL
    └── modules/
        ├── session/
        │   ├── controllers/      # Rotas de cadastro, login e atualização de tokens
        │   ├── decorators/       # Metadados para rotas públicas
        │   ├── dtos/
        │   │   ├── requests/
        │   │   └── responses/
        │   ├── guards/           # Guard de autenticação JWT
        │   ├── models/           # Modelo do token de atualização armazenado
        │   ├── services/         # Autenticação e lógica de credenciais
        │   └── utils/            # Hash de senha e utilitários JWT
        ├── user/
        │   ├── controllers/
        │   ├── dtos/
        │   │   ├── requests/
        │   │   ├── responses/
        │   │   └── validators/
        │   ├── models/
        │   └── services/
        └── study/
            ├── controllers/      # Rotas de estudos e catálogo de chatbots
            ├── cuq/
            │   ├── controllers/
            │   ├── dtos/
            │   │   ├── requests/
            │   │   └── responses/
            │   ├── models/       # Persistência de avaliações CUQ
            │   └── services/     # Questionário, validação e cálculo do escore
            ├── dtos/
            │   ├── requests/
            │   └── responses/
            ├── guards/           # Autorização de administradores
            ├── models/           # Modelos de estudo, chatbot e relação
            ├── participants/
            │   ├── controllers/
            │   ├── dtos/
            │   │   ├── requests/
            │   │   └── responses/
            │   ├── models/       # Consentimento, sessão anônima e demografia
            │   └── services/     # Estudo público e contrabalanceamento
            ├── results/
            │   └── dtos/
            │       └── responses/
            └── services/         # Regras de estudo/chatbot e carga inicial do catálogo
test/
├── comparative-study.e2e-spec.ts
├── study-flow.e2e-spec.ts
├── study-results.e2e-spec.ts
├── study-validation.e2e-spec.ts
├── helpers/
│   └── study-e2e-context.ts     # Provedores em memória compartilhados nos E2E
└── jest-e2e.json
```

Os testes unitários (`*.spec.ts`) ficam junto dos arquivos de código que cobrem.
O diretório `test/` contém testes HTTP de ponta a ponta e o contexto em memória
compartilhado entre eles.

### Padrão de organização do código

O código segue as convenções de módulos e injeção de dependências do NestJS:

- **Controllers** mapeiam rotas HTTP, documentam-nas com decorators do Swagger
  e delegam o trabalho da aplicação aos services.
- **Services** implementam as regras de negócio e coordenam os modelos
  Sequelize.
- **Models** definem tabelas PostgreSQL, campos e relações usando
  `sequelize-typescript`.
- **Interfaces** ficam junto às implementações, com os nomes
  `*.controller.interface.ts` e `*.service.interface.ts`.
- **DTOs de requisição** ficam em `dtos/requests/` e terminam em
  `*-req.dto.ts`. Eles definem e validam os dados recebidos com
  `class-validator` e `class-transformer`.
- **DTOs de resposta** ficam em `dtos/responses/` e terminam em
  `*-res.dto.ts`. Eles descrevem o formato das respostas e os schemas do Swagger.
- **Submódulos de funcionalidade**, como `study/cuq`,
  `study/participants` e `study/results`, mantêm juntos controllers, services,
  models e DTOs relacionados.
- **Testes unitários** usam o sufixo `*.spec.ts`. **Testes E2E** usam
  `*.e2e-spec.ts`.

### Requisitos e configuração

Instale Node.js com npm e disponibilize um servidor PostgreSQL. Na raiz do
repositório, crie um arquivo `.env` com as credenciais do banco e o segredo JWT:

```dotenv
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=altere-para-sua-senha-local
DB_NAME=cuq_assessment_tool
JWT_SECRET=substitua-por-um-segredo-aleatorio-longo
# E-mails de redefinição de senha (opcionais localmente)
FRONTEND_URL=http://localhost:3001
BREVO_API_KEY=
MAIL_FROM=
```

`PORT` e `DB_PORT` são opcionais; os padrões são `3000` e `5432`.
Os e-mails de redefinição de senha são enviados pela API HTTPS do
[Brevo](https://www.brevo.com), porque o plano gratuito do Render bloqueia SMTP.
`BREVO_API_KEY` é uma chave de API do Brevo, `MAIL_FROM` um remetente verificado
no Brevo e `FRONTEND_URL` o endereço do front-end usado no link (padrão
`http://localhost:3001`). `MAIL_FROM_NAME` é opcional (padrão `CUQ Lab`). Sem
`BREVO_API_KEY`, nenhum e-mail é enviado e o link aparece no log do servidor,
o que basta para desenvolvimento local.
`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` e `JWT_SECRET` precisam ser
configurados. Não versione credenciais reais.

O Sequelize está configurado com `autoLoadModels: true` e `synchronize: true`.
A aplicação sincroniza o schema dos modelos na inicialização; este repositório
atualmente não fornece migrations. Faça backup dos dados de produção e revise
alterações de schema antes de publicar.
Na inicialização, o catálogo de chatbots é completado com registros externos
padrão caso tenha menos de dez itens. Os registros existentes são preservados,
e as URLs padrão são verificadas para evitar duplicação nos próximos inícios.

### Instalar e iniciar

Execute os comandos na raiz do repositório:

```bash
# Instalar dependências
npm install

# Iniciar em modo watch para desenvolvimento local
npm run start:dev
```

Outros comandos úteis:

```bash
# Iniciar sem watch
npm run start

# Iniciar com o depurador do Node.js
npm run start:debug

# Compilar e iniciar a aplicação compilada
npm run build
npm run start:prod
```

Por padrão, a API escuta na porta `3000`. Defina `PORT` para usar outra porta.

### Swagger / OpenAPI

Com a aplicação rodando localmente, acesse:

```text
http://localhost:3000/cuq_assessment_tool_backend/swagger
```

O prefixo global deriva do campo `name` em `package.json`; se o nome ou a porta
mudar, ajuste a URL. O Swagger documenta DTOs de requisição e resposta,
autenticação e parâmetros das rotas. Na inicialização, a aplicação também grava
um documento OpenAPI em `swagger.json` no diretório de trabalho.

### Testes e comandos de qualidade

```bash
# Testes unitários
npm test -- --runInBand

# Testes unitários em modo watch
npm run test:watch

# Testes end-to-end
npm run test:e2e -- --runInBand

# Cobertura dos testes unitários
npm run test:cov

# Lint do código e dos testes
npm run lint

# Formatação do código e dos testes
npm run format
```

Os testes unitários cobrem validação, cálculo do CUQ, comportamento das
participações/sessões e agregação de resultados. Os testes E2E exercitam o ciclo principal do estudo, a ordem comparativa dos chatbots, erros de consentimento e validação, autorização, resultados e exportação. As suítes E2E usam provedores
de modelos em memória e não precisam de uma conexão PostgreSQL ativa.
