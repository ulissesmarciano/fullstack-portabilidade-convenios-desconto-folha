# Portabilidade de Convênios de Desconto em Folha

Case full-stack demonstrativo de uma plataforma para autorizar e acompanhar a portabilidade de parcelas de
convênios de desconto em folha. A solução é composta por um frontend React, uma API Spring Boot, PostgreSQL e
um simulador HTTP da Central de Convênios.

> **Escopo:** projeto técnico demonstrativo. O simulador e os dados são fictícios; a aplicação não se conecta a
> instituições financeiras reais nem deve ser usada para processar dados de produção.

## Visão geral

O beneficiário informa seus dados, autoriza a consulta, escolhe parcelas elegíveis e fornece uma conta de destino.
O backend valida a solicitação, persiste os dados necessários e encaminha a operação à Central simulada. A
interface acompanha o protocolo até a confirmação ou rejeição.

```mermaid
flowchart LR
    U[Beneficiário no navegador]
    F[Frontend React<br/>TanStack Start / Vite :8080]
    B[API Spring Boot<br/>:8081]
    D[(PostgreSQL<br/>:5432)]
    C[Central simulada<br/>Node.js :4000]

    U --> F
    F -->|/api/**| B
    B --> D
    B -->|HTTP| C
```

O frontend conversa apenas com a API Java. O backend é responsável por integrar a Central e persistir
autorizações, parcelas selecionadas e operações.

## Repositório

| Caminho | Responsabilidade |
|---|---|
| [`solution-react/`](./solution-react/) | Interface React, fluxo de portabilidade, consultas e testes de frontend |
| [`solution-backend/`](./solution-backend/) | API Spring Boot, persistência e integração com a Central |
| [`mock-central.js`](./mock-central.js) | Simulador da Central de Convênios, na raiz do projeto, porta 4000 |
| [`solution-backend/README.md`](./solution-backend/README.md) | Documentação detalhada do backend |
| [`solution-react/README.md`](./solution-react/README.md) | Documentação detalhada do frontend |

## Tecnologias

### Frontend

- React 19 e TypeScript;
- TanStack Start e TanStack Router para aplicação e rotas;
- Vite 8 para desenvolvimento e build;
- Tailwind CSS 4 e Radix UI para interface;
- Vitest e Testing Library para testes.

O build está configurado com o preset `cloudflare-module` do Nitro. O modo de produção é voltado a Cloudflare
Workers; o projeto não possui atualmente uma imagem Docker própria para o frontend.

### Backend

- Java 24 e Spring Boot 4.2;
- Spring MVC, Bean Validation e Spring Data JPA;
- PostgreSQL 16;
- `RestClient` para integração HTTP com a Central;
- JUnit, Mockito, MockMvc e `MockRestServiceServer` na suíte de testes.

### Simulador

`mock-central.js` usa o módulo HTTP nativo do Node.js. Ele fornece respostas fixas para os cenários do case e
simula o processamento assíncrono das operações.

## Bibliotecas e justificativas

| Biblioteca/tecnologia | Uso e justificativa |
|---|---|
| React e TypeScript | Construção da interface em componentes e tipagem dos dados do fluxo. |
| TanStack Start e TanStack Router | Estrutura da aplicação e navegação entre as rotas. |
| Vite | Servidor de desenvolvimento e ferramenta de build do frontend. |
| Tailwind CSS, Radix UI e Lucide React | Estilização, componentes acessíveis e ícones da interface. |
| Vitest e Testing Library | Testes de componentes e fluxos do frontend em ambiente DOM. |
| Spring Boot MVC | Implementação da API REST Java no modelo síncrono do projeto. |
| Spring Data JPA e PostgreSQL | Persistência relacional das autorizações, parcelas e operações. |
| Bean Validation | Validação declarativa dos dados recebidos pela API. |
| Spring `RestClient` | Comunicação HTTP com a Central, mantendo a integração isolada e compatível com Spring MVC. |
| JUnit, Mockito, MockMvc e `MockRestServiceServer` | Testes de serviços, controllers e integração HTTP sem depender do simulador real. |

## Fluxo funcional

1. **Autorização:** a interface exige que o usuário marque o consentimento. O backend solicita uma autorização à
   Central e registra o beneficiário e a autorização retornada.
2. **Agenda:** o frontend consulta a agenda pelo identificador do beneficiário. O backend obtém os dados da Central
   e retorna somente parcelas com status `ABERTA`.
3. **Seleção e conta:** o usuário escolhe parcelas e informa os dados de destino. O total e os dados exibidos são
   calculados no frontend.
4. **Solicitação:** o backend verifica a autorização, consulta novamente a agenda para validar cada parcela e
   inicia a operação na Central. A operação é persistida localmente com status `PENDENTE`.
5. **Acompanhamento:** enquanto a operação estiver pendente, o backend consulta a Central. Quando resolvida,
   persiste o estado terminal e a interface atualiza o resultado.

### Cenários do simulador

| Beneficiário | Agenda | Resultado da operação |
|---|---|---|
| `BEN001` | Duas parcelas abertas de `CONV01` | `CONFIRMADA` após aproximadamente 5 segundos |
| `BEN002` | Uma parcela aberta de `CONV02` | `REJEITADA` após aproximadamente 5 segundos |
| `BEN_ERRO` | Sem parcelas cadastradas | Erro HTTP 503 ao iniciar uma operação |
| `BEN999` | Agenda vazia | Não possui parcelas disponíveis |

## Executar localmente

### Pré-requisitos

- Docker com Docker Compose;
- Node.js compatível com Vite 8 (Node 20.19+ ou 22.12+) e npm;
- Java 24 para executar o backend fora de container.

Os comandos abaixo usam PowerShell e partem da **raiz do projeto**. No modo local, o Docker inicia o PostgreSQL;
o simulador, a API Java e o frontend rodam como processos locais. Mantenha cada serviço em um terminal separado.

Instale as dependências do frontend uma vez:

```powershell
Set-Location .\solution-react
npm.cmd ci
```

Inicie os serviços nesta ordem:

**Terminal 1 — PostgreSQL via Docker**

```powershell
Set-Location .\solution-backend
docker compose up -d
```

O `docker-compose.yml` do backend inicia somente o banco de dados.

**Terminal 2 — simulador da Central**

```powershell
Set-Location .
node .\mock-central.js
```

**Terminal 3 — API Java**

```powershell
Set-Location .\solution-backend
.\mvnw.cmd spring-boot:run
```

**Terminal 4 — frontend React**

```powershell
Set-Location .\solution-react
npm.cmd run dev
```

Acesse `http://localhost:8080`. O frontend chama a API Java em
`http://localhost:8081/api`, definida por `VITE_CENTRAL_URL` em `solution-react/.env`. Apesar do nome da variável,
seu valor aponta para o **backend Java**, não para o simulador. O backend libera por CORS a origem
`http://localhost:8080`.

### Executar o backend em Docker

O Dockerfile do backend está em [`solution-backend/Dockerfile`](./solution-backend/Dockerfile). O banco e o
simulador continuam sendo serviços separados. Para essa opção, mantenha o PostgreSQL e o simulador iniciados
(terminais 1 e 2 acima) e execute o backend em container, em vez de usar `spring-boot:run`:

```powershell
Set-Location .\solution-backend
docker build -t solution-backend:local .
docker run --rm --name solution-backend -p 8081:8081 `
  -e DB_HOST=host.docker.internal `
  -e CENTRAL_BASE_URL=http://host.docker.internal:4000 `
  solution-backend:local
```

Em outra plataforma, ajuste os nomes de host à rede Docker utilizada. O arquivo
[`solution-backend/docker-compose.yml`](./solution-backend/docker-compose.yml) inicia somente o PostgreSQL, não a
API nem o simulador.

## Configuração

### Backend

As variáveis são opcionais; os valores padrão correspondem à execução local:

| Variável | Padrão | Uso |
|---|---|---|
| `SERVER_PORT` | `8081` | Porta HTTP da API |
| `DB_HOST` | `localhost` | Host PostgreSQL |
| `DB_PORT` | `5432` | Porta PostgreSQL |
| `DB_NAME` | `solution` | Banco de dados |
| `DB_USER` | `postgres` | Usuário do banco |
| `DB_PASSWORD` | `postgres` | Senha do banco |
| `CENTRAL_BASE_URL` | `http://localhost:4000` | URL base do simulador/serviço Central |
| `CENTRAL_CONNECT_TIMEOUT_MS` | `3000` | Timeout de conexão HTTP com a Central |
| `CENTRAL_READ_TIMEOUT_MS` | `5000` | Timeout de leitura HTTP da Central |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:8080` | Origens autorizadas para `/api/**`, separadas por vírgula |

### Frontend

| Variável | Padrão no `.env` | Uso |
|---|---|---|
| `VITE_CENTRAL_URL` | `http://localhost:8081/api` | URL base da API Java consumida pelo navegador |

Variáveis com prefixo `VITE_` são incorporadas ao bundle e podem ser lidas pelo navegador. Não coloque credenciais
ou segredos nelas.

## API do backend

Base local: `http://localhost:8081/api`. Todos os endpoints abaixo são implementados pelo backend Java.

### `POST /autorizacoes`

Registra a autorização na Central e persiste localmente o beneficiário e a autorização.

**Requisição**

```json
{
  "beneficiarioId": "BEN001",
  "convenioId": "CONV01"
}
```

**Resposta `201 Created`**

```json
{
  "beneficiarioId": "BEN001",
  "autorizacaoId": "uuid-retornado-pela-central",
  "autorizado": true,
  "dataHora": "2026-12-02T03:00:00Z"
}
```

### `GET /beneficiarios/{id}/agenda`

Consulta a Central e retorna parcelas `ABERTA`. Se o beneficiário não tiver agenda no simulador, retorna `200 OK`
com uma lista vazia.

**Resposta `200 OK`**

```json
[
  {
    "parcelaId": "P001",
    "convenioId": "CONV01",
    "valor": 150.00,
    "dataDesconto": "2026-01-10",
    "status": "ABERTA"
  }
]
```

### `POST /operacoes-portabilidade`

Inicia uma operação. `parcelaIds` não pode ser vazio; `beneficiarioId` e `contaDestino` são obrigatórios.
`contaDestino` é recebida como texto já formatado pelo frontend.

**Requisição**

```json
{
  "beneficiarioId": "BEN001",
  "parcelaIds": ["P001", "P002"],
  "contaDestino": "001/0001/12345-6 (CORRENTE)"
}
```

**Resposta `202 Accepted`**

```json
{
  "protocolo": "uuid-retornado-pela-central",
  "beneficiarioId": "BEN001",
  "status": "PENDENTE",
  "motivoRejeicao": null,
  "parcelaIds": ["P001", "P002"],
  "contaDestino": "001/0001/12345-6 (CORRENTE)",
  "criadoEm": "2026-12-02T03:00:00Z",
  "atualizadoEm": "2026-12-02T03:00:00Z",
  "retryAfterSegundos": null
}
```

### `GET /operacoes-portabilidade/{protocolo}`

Consulta uma operação persistida. Enquanto estiver pendente, responde `200 OK` com `status: "PENDENTE"` e pode
incluir `retryAfterSegundos`. Operações já resolvidas são lidas do banco sem nova consulta à Central.

**Resposta pendente**

```json
{
  "protocolo": "uuid-retornado-pela-central",
  "beneficiarioId": "BEN001",
  "status": "PENDENTE",
  "motivoRejeicao": null,
  "parcelaIds": ["P001", "P002"],
  "contaDestino": "001/0001/12345-6 (CORRENTE)",
  "criadoEm": "2026-12-02T03:00:00Z",
  "atualizadoEm": "2026-12-02T03:00:00Z",
  "retryAfterSegundos": 2
}
```

Os estados internos são `PENDENTE`, `CONFIRMADA`, `REJEITADA` e `ERRO`. Se a Central não encontrar o protocolo,
o backend persiste `ERRO`; se a Central estiver indisponível durante uma consulta, devolve o último estado
conhecido.

### Erros

As respostas seguem o formato `{ "erro": "...", "codigo": "..." }`.

| HTTP | Código típico | Situação |
|---|---|---|
| `400` | `VALIDACAO` | Corpo inválido ou campos obrigatórios ausentes |
| `404` | `OPERACAO_NAO_ENCONTRADA` | Protocolo não cadastrado no backend |
| `422` | `BENEFICIARIO_NAO_AUTORIZADO` | Beneficiário ainda não autorizado |
| `422` | `PARCELA_INVALIDA` | Parcela inexistente ou não aberta na agenda atual |
| `503` | `CENTRAL_INDISPONIVEL` | Falha de comunicação ou indisponibilidade da Central |
| `500` | `ERRO_INTERNO` | Erro inesperado, com mensagem genérica ao cliente |

## Decisões técnicas e comportamento

- A integração com a Central fica isolada em `CentralConvenioClient`; serviços de domínio não montam chamadas HTTP
  diretamente nos controllers.
- A agenda é consultada novamente no início da portabilidade. O backend verifica que cada parcela solicitada ainda
  existe e está `ABERTA`, em vez de confiar no estado mantido pelo navegador.
- O polling da API própria usa HTTP `200` e informa o intervalo no campo `retryAfterSegundos`. O protocolo da
  Central, por outro lado, usa `204` e o header `Retry-After` enquanto pendente; o backend converte os contratos.
- Ao consultar, o banco é a fonte de resposta para estados terminais. Para `PENDENTE`, o backend consulta a Central;
  se a Central falhar temporariamente, conserva e devolve o estado pendente local.
- Os dados da operação e os registros de autorização são persistidos em PostgreSQL via JPA. O esquema é atualizado
  por `spring.jpa.hibernate.ddl-auto=update`, sem ferramenta de migração nesta versão.
- O frontend mantém histórico de operações em memória na sessão atual e agenda polling automático usando o
  intervalo recebido. Recarregar a página limpa a lista local, mas não apaga as operações persistidas pelo backend.

## Testes e build

### Backend

O teste `SolutionApplicationTests` sobe o contexto Spring completo e, portanto, precisa do PostgreSQL ativo. O
simulador não é necessário para executar a suíte, pois as chamadas externas nos testes específicos são simuladas.

```powershell
Set-Location .\solution-backend
docker compose up -d
.\mvnw.cmd test
```

### Frontend

```powershell
Set-Location .\solution-react
npm.cmd test
npm.cmd run build
```

O build gera a aplicação Nitro em `.output/`, no formato de módulo Cloudflare configurado no projeto. Para
produção, use o fluxo de deploy do Nitro/Wrangler descrito na documentação do frontend.

## Uso de inteligência artificial

Ferramentas de IA foram usadas como apoio à exploração do código, implementação, elaboração de testes e documentação.
Usei o Claude Code para analisar o documento do desafio e criar o [`TASKS.md`](./TASKS.md) com as tarefas necessárias.
Depois, usei esse arquivo como roteiro e executei as tarefas para desenvolver o backend e o frontend. A IA também
apoiou a implementação, a elaboração de testes e a documentação. As decisões técnicas foram avaliadas durante o
desenvolvimento, e o código e os testes foram verificados antes de considerar as alterações concluídas. Os READMEs
específicos do [backend](./solution-backend/README.md) e do [frontend](./solution-react/README.md) detalham esse uso.

## O que ficou de fora por falta de tempo e próximos passos

A prioridade foi concluir e testar o fluxo principal de ponta a ponta. Os itens abaixo são limitações desta entrega
e evoluções que eu faria em seguida:

- **Idempotência incompleta:** o frontend gera e envia o header `Idempotency-Key`, mas o backend ainda não o lê nem
  deduplica solicitações. O bloqueio de submissão simultânea no navegador é apenas proteção de interface.
- **Ampliar observabilidade e cobertura de erros:** o tratamento básico já está implementado para validação, regras
  de negócio, falhas de comunicação com a Central e erros inesperados, com respostas padronizadas. Como próximo
  passo, ampliaria os testes para outros erros de entrada e integração e adicionaria logs estruturados e correlação
  de requisições.
- **Consentimento não persistido:** a interface exige a marcação do checkbox, mas o contrato atual da API não
  recebe esse valor; a autorização registrada representa o opt-in técnico solicitado ao simulador.
- **Sem autenticação/autorização de usuário:** a API é aberta no ambiente demonstrativo, sem identidade ou controle
  de acesso.
- **Dados sensíveis:** a conta de destino é persistida como texto; o protótipo não implementa criptografia,
  mascaramento, retenção ou controles de acesso apropriados para dados reais.
- **Banco:** `ddl-auto=update` e credenciais padrão são conveniências de desenvolvimento, não configuração de
  produção. Próximos passos incluem migrations e gestão segura de segredos.
- **Auditoria:** não existe entidade de eventos para registrar cada transição de status; os timestamps da operação
  fornecem apenas uma trilha básica.
- **Histórico no frontend:** a lista exibida é de sessão e não é reidratada do backend.
- **Central simulada:** o mock mantém operações em memória e perde o estado ao reiniciar; não representa
  disponibilidade, contratos ou segurança de uma integração real.
- **Deploy frontend:** não há Dockerfile para o frontend porque o preset atual gera um worker Cloudflare, não uma
  aplicação Node tradicional. Para hospedar em outro runtime, é necessário escolher/adaptar o preset e validar a
  saída correspondente.

Para detalhes de implementação e organização interna, consulte os READMEs específicos do
[backend](./solution-backend/README.md) e do [frontend](./solution-react/README.md).
