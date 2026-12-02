# Plataforma de Portabilidade de Convênios de Desconto em Folha

Backend (Spring Boot) de uma plataforma que permite a um beneficiário autorizar a portabilidade de parcelas de
convênio de desconto em folha para outra instituição, integrando com uma Central de Convênios simulada
(`mock-central.js`).

> Status desta entrega: **backend completo até os endpoints próprios da API** (modelagem de domínio, client HTTP da
> Central, endpoints REST, tratamento de erros e suíte de testes unitários), **integrado ao frontend React**
> (`solution-react/`, repositório irmão) via CORS. Idempotência formal e diferenciais opcionais **não foram
> implementados** — ver [O que ficou de fora](#o-que-ficou-de-fora-e-próximos-passos).

## Sumário

- [Arquitetura](#arquitetura)
- [Como executar](#como-executar)
- [Exemplo de uso (fluxo completo)](#exemplo-de-uso-fluxo-completo)
- [Decisões técnicas](#decisões-técnicas)
- [Bibliotecas externas](#bibliotecas-externas)
- [Como a IA foi usada](#como-a-ia-foi-usada)
- [O que ficou de fora e próximos passos](#o-que-ficou-de-fora-e-próximos-passos)

## Arquitetura

```
controller/   endpoints REST da nossa API (/api/**)
service/      regras de negócio e orquestração
client/central/  client HTTP isolado para a Central de Convênios (RestClient) + seus próprios DTOs
entity/       entidades JPA (Beneficiario, Autorizacao, Parcela, OperacaoPortabilidade)
repository/   Spring Data JPA
dto/          contratos de entrada/saída da nossa API (records)
exception/    exceções de negócio + @RestControllerAdvice central
config/       beans de configuração (JPA, RestClient da Central)
```

Fluxo: `controller` nunca fala com a Central diretamente — sempre via `service`, que por sua vez usa o
`CentralConvenioClient`. Erros de integração (timeout, 503, 404) viram exceções próprias, traduzidas pelo
`GlobalExceptionHandler` num formato único (`{erro, codigo}`).

## Como executar

Pré-requisitos: Java 24, Docker (para o Postgres) e Node.js (para o simulador).

```bash
# 1. Banco de dados
docker compose up -d

# 2. Simulador da Central de Convênios (porta 4000), a partir de solution-backend/
node ../mock-central.js

# 3. Backend (porta 8081)
./mvnw spring-boot:run

# Testes (o contexto Spring completo precisa do PostgreSQL; o mock da Central não é necessário)
./mvnw test
```

### Executar o backend em container

Na pasta `solution-backend`, construa a imagem e inicie o container:

```bash
docker build -t solution-backend .
docker run --rm -p 8081:8081 \
  -e DB_HOST=host.docker.internal \
  -e CENTRAL_BASE_URL=http://host.docker.internal:4000 \
  solution-backend
```

O container precisa alcançar o PostgreSQL e o simulador da Central. Ajuste `DB_HOST` e
`CENTRAL_BASE_URL` conforme a rede onde esses serviços estão executando.

**Frontend:** `solution-react/` (repositório irmão) já aponta para este backend — `VITE_CENTRAL_URL=http://localhost:8081/api`
em `solution-react/.env` — e é liberado por CORS (ver `CORS_ALLOWED_ORIGINS` abaixo, default é a porta 8080 do
servidor de desenvolvimento do Vite). Suba os 3 processos acima e depois `npm run dev` em `solution-react/`.

### Variáveis de ambiente (todas opcionais, com default para rodar local sem configurar nada)

| Variável | Default | Uso |
|---|---|---|
| `DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_USER` / `DB_PASSWORD` | `localhost` / `5432` / `solution` / `postgres` / `postgres` | Datasource e `docker-compose.yml` (mesmas variáveis, mesmos defaults) |
| `CENTRAL_BASE_URL` | `http://localhost:4000` | URL base da Central de Convênios |
| `CENTRAL_CONNECT_TIMEOUT_MS` / `CENTRAL_READ_TIMEOUT_MS` | `3000` / `5000` | Timeouts do client HTTP da Central |
| `SERVER_PORT` | `8081` | Porta HTTP do backend (separada da 8080, usada pelo Vite) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:8080` | Origens liberadas para `/api/**` (lista separada por vírgula) |

## Exemplo de uso (fluxo completo)

Com os 3 processos do passo anterior no ar:

```bash
# 1. Opt-in do beneficiário (chama a Central e persiste localmente)
curl -s -X POST localhost:8081/api/autorizacoes -H "Content-Type: application/json" \
  -d '{"beneficiarioId":"BEN001","convenioId":"CONV01","nome":"Fulano"}'

# 2. Consultar agenda (parcelas elegíveis, via Central)
curl -s localhost:8081/api/beneficiarios/BEN001/agenda

# 3. Iniciar portabilidade (persiste como PENDENTE e retorna o protocolo da Central)
curl -s -X POST localhost:8081/api/operacoes-portabilidade -H "Content-Type: application/json" \
  -d '{"beneficiarioId":"BEN001","parcelaIds":["P001","P002"],"contaDestino":"CONTA-123"}'

# 4. Acompanhar o status (repetir após alguns segundos até sair de PENDENTE)
curl -s localhost:8081/api/operacoes-portabilidade/<protocolo-retornado-no-passo-3>
```

Use `BEN002` para ver o cenário de rejeição e `BEN_ERRO` para ver a Central respondendo 503 (ver `curls.md`).

## Decisões técnicas

### Modelagem

- `Beneficiario.beneficiarioId` (String, ex. `BEN001`) é a própria chave primária, em vez de um id interno
  numérico + coluna separada para o "id externo". Tanto a Central quanto nossa API sempre endereçam o beneficiário
  por esse valor; um id duplicado só criaria tradução sem necessidade.
- `OperacaoPortabilidade` ↔ `Parcela` é `@ManyToMany` (tabela `operacao_parcela`) para dar uma trilha relacional de
  quais parcelas foram selecionadas em cada operação — a entidade `EventoOperacao` (diferencial do desafio, histórico
  completo de transições de status) não foi implementada.
- `Parcela.status` é `String` (não enum): esse campo espelha um vocabulário controlado pela Central, fora do nosso
  domínio; um enum quebraria a desserialização se a Central mandasse um valor novo no futuro. Já
  `Autorizacao.status`/`OperacaoPortabilidade.status` são enums Java, porque são estados que a própria aplicação
  controla integralmente.
- Migrations via `spring.jpa.hibernate.ddl-auto=update` (documentado aqui, conforme permitido pelo enunciado) em vez
  de Flyway/Liquibase — escolha de escopo para um desafio técnico, não recomendaria `ddl-auto=update` em produção.

### Client HTTP da Central (`CentralConvenioClient`)

- `RestClient` (não `RestTemplate`/`WebClient`): a aplicação é Servlet MVC (bloqueante), então `RestClient` é a API
  atual recomendada pelo Spring para esse caso — mais simples que `WebClient` (que é pensado para WebFlux) e mais
  moderna que `RestTemplate`.
- Uma única exceção, `CentralIndisponivelException`, cobre tanto o 503 simulado (`BEN_ERRO`, mensagem extraída do
  corpo `{erro}` da própria Central) quanto timeout/conexão recusada — do ponto de vista de quem chama o client,
  "a Central respondeu que está fora" e "a Central não respondeu" são a mesma condição prática.
- `404` ("protocolo não encontrado") na consulta de operação **não** é tratado como exceção: é um resultado válido
  de uma consulta de polling. O retorno de `consultarOperacao` é um `sealed interface` (`CentralOperacaoConsulta`)
  com variantes `Pendente`/`Resolvida`/`NaoEncontrada`, permitindo `switch` exaustivo em quem consome.

### Endpoints e estratégia de polling/cache (`GET /api/operacoes-portabilidade/{protocolo}`)

O enunciado pede explicitamente para decidir essa estratégia. Implementada assim:

1. Lê o banco primeiro. Se o status já é terminal (`CONFIRMADA`/`REJEITADA`/`ERRO`), responde direto do banco —
   **não** consulta a Central de novo (ela já disse a verdade final, não há porquê perguntar outra vez).
2. Se está `PENDENTE`, consulta a Central:
   - Ainda pendente (`204` + `Retry-After`) → devolve o estado atual do banco + `retryAfterSegundos` (dica de
     intervalo para o polling do frontend), sem alterar nada.
   - Resolvida (`200`) → atualiza status/motivo no banco e devolve atualizado.
   - Protocolo sumiu da Central (`404`) → vira `ERRO` permanente no banco (com motivo explicativo), parando de
     insistir num protocolo que não existe mais.
   - Central indisponível (timeout/503) → a falha é **absorvida dentro do service** (log de aviso) e devolve o
     último estado `PENDENTE` conhecido, em vez de propagar um erro 5xx para uma simples checagem de status.

Outra decisão relevante: `POST /api/operacoes-portabilidade` recebe só `parcelaIds[]` (sem detalhes), mas busca a
agenda da Central de novo antes de confirmar — tanto para validar que cada `parcelaId` existe e está `ABERTA`
(gera o erro `PARCELA_INVALIDA`) quanto para persistir os dados completos da parcela (valor, data, convênio) como
trilha de auditoria. Custa uma chamada HTTP extra à Central por operação iniciada; aceitei essa troca porque é a
única forma de validar e auditar de verdade com os dados que o endpoint recebe.

Erros de regra de negócio (beneficiário não autorizado, parcela inválida) viram `422 Unprocessable Entity`; não
encontrado vira `404`; Central indisponível vira `503`; corpo inválido (`@Valid`) vira `400`. Todos no formato
`{ "erro": "...", "codigo": "..." }`.

### Integração com o frontend (CORS e porta)

- O backend passou a subir na porta `8081` (`server.port`, antes era o default `8080` do Spring Boot) porque o
  servidor de desenvolvimento do Vite (`solution-react/`) já usa `8080` de forma fixa (`strictPort: true`); mover a
  porta do backend evita a colisão sem mexer na configuração do frontend.
- CORS é liberado apenas para `/api/**` (nunca para `/actuator` ou outras rotas) e apenas para as origens listadas em
  `app.cors.allowed-origins`/`CORS_ALLOWED_ORIGINS` (default `http://localhost:8080`, a origem do Vite em
  desenvolvimento) — ver `config/CorsConfig.java`. Todos os métodos usados pela API própria são liberados, assim como
  todos os headers (`allowedHeaders("*")`), necessário para o preflight do header customizado `Idempotency-Key` que o
  frontend já envia. Não há `allowCredentials`, pois a integração não usa cookies/sessão.

### Escolhas de escopo

Priorizei profundidade no backend (modelagem + integração + API + testes) em vez de tentar cobrir todas as 8 seções
do desafio pela metade. Ver [O que ficou de fora](#o-que-ficou-de-fora-e-próximos-passos) para o que isso deixou de
lado conscientemente.

## Bibliotecas externas

| Biblioteca | Por quê |
|---|---|
| `spring-boot-starter-web` | API REST (Spring MVC) |
| `spring-boot-starter-data-jpa` + driver `postgresql` | Persistência relacional |
| `spring-boot-starter-validation` | `@Valid`/Bean Validation nos DTOs de entrada |
| `spring-boot-starter-actuator` | Healthcheck básico (`/actuator`) |
| `spring-boot-devtools` | Restart automático em desenvolvimento |
| `spring-boot-starter-test` (JUnit 5, Mockito, AssertJ) | Testes unitários |
| `spring-boot-starter-webmvc-test` | `@WebMvcTest`/MockMvc para testes de controller (módulo separado nesta versão do Boot — ver nota abaixo) |

Nenhuma biblioteca de terceiros fora do ecossistema Spring foi adicionada — o escopo não pediu nada que o Spring Boot
não cubra nativamente (ex.: não usei WireMock porque `MockRestServiceServer`, já incluso em `spring-test`, cobriu a
mesma necessidade para testar o client HTTP).

> Nota de ambiente: este projeto está no Spring Boot 4.2.0 (Spring Framework 7.1.0), cuja modularização de
> autoconfiguração é mais granular que a 3.x — por exemplo `@WebMvcTest` e `TestRestTemplate` não vêm mais
> junto com `spring-boot-starter-test` por padrão. Isso foi descoberto na prática durante a escrita dos testes
> (ver seção seguinte).

## Como a IA foi usada

Todo o backend foi desenvolvido com **Claude Code**, de forma incremental e task a task (seguindo o `TASKS.md`),
nesta ordem: modelagem de domínio → client HTTP da Central → endpoints da API → testes unitários → este README.

- **Planejamento antes de codar**: para cada task (modelagem, client HTTP, endpoints), a IA explorou o código
  existente e o contrato real do `mock-central.js`/`curls.md`, apresentou um plano por escrito com as decisões de
  design em aberto (ex.: usar `protocolo` da Central como id da rota em vez de um id interno; reconsultar a agenda
  antes de confirmar uma portabilidade) **antes** de escrever qualquer código, para revisão humana.
- **Verificação real, não só "parece certo"**: depois de cada task, o código foi de fato compilado e executado
  contra o `mock-central.js` e o Postgres reais (não só lido/revisado) — incluindo descobrir e corrigir, via
  inspeção direta dos `.jar` com `javap`/`unzip` (não suposição), que: (a) o bean `RestClient.Builder`
  autoconfigurado pelo Boot não estava disponível neste setup (corrigido construindo o `RestClient` diretamente via
  `RestClient.builder()`); (b) `TestRestTemplate` não existe mais nesta versão do Boot; (c) `@WebMvcTest` mudou de
  pacote e precisa de uma dependência própria (`spring-boot-starter-webmvc-test`).
- **Testes gerados pela IA, a meu pedido**: a suíte de testes unitários (40 testes — Mockito para os services,
  `MockRestServiceServer` para o client HTTP, `@WebMvcTest` para os controllers) foi gerada depois da implementação,
  cobrindo o fluxo feliz, a rejeição (`BEN002`), a indisponibilidade da Central (`BEN_ERRO`/timeout), validação de
  entrada e os principais erros de negócio (beneficiário não autorizado, parcela inválida, operação não encontrada).
  Revisei os testes gerados antes de aceitar — nenhum foi aceito sem rodar e confirmar o resultado.
- **Decisões de design permaneceram minhas**: a IA propôs alternativas e trade-offs (ex.: `422` vs `409` para erro
  de negócio; absorver timeout da Central na consulta de status em vez de propagar erro 5xx), mas cada decisão de
  modelagem e de contrato de API foi apresentada para aprovação antes de virar código.

## O que ficou de fora e próximos passos

Por falta de tempo, não implementei (em ordem do que eu faria a seguir):

1. **Idempotência (task 4)** — não implementada. O frontend já envia uma chave de idempotência no header
   `Idempotency-Key` em toda chamada de `POST /api/operacoes-portabilidade`, mas o backend ainda não a lê. Próximo
   passo: ler esse header e associá-lo à `OperacaoPortabilidade`, com constraint única no banco, para que um duplo
   clique ou retry de rede não crie duas operações para a mesma intenção.
2. **Logs estruturados e `@ControllerAdvice` mais completo (task 4)** — hoje há logging mínimo (SLF4J,
   avisos pontuais de falha de integração) e o `GlobalExceptionHandler` cobre só os casos que as tasks 2/3 geram;
   não há correlação de requisição (trace id) nem formato estruturado (JSON) de log.
3. **Diferenciais (task 8)**: assinatura/HMAC nas mensagens à Central, e a entidade `EventoOperacao` para trilha de
   auditoria completa (hoje a auditoria é parcial, via os registros de `Parcela`/`OperacaoPortabilidade` com
   timestamps).
4. **Repositório público no GitHub** — ainda não criado; este diretório não é um repositório git neste momento.
