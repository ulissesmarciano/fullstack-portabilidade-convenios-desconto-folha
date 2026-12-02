# Contrato de endpoints do backend

> **Nota (superado):** este documento é a proposta original de contrato, escrita antes de o backend Java existir.
> O backend em `solution-backend/` já foi implementado com um contrato real, que difere do proposto abaixo em
> vários pontos (base path `/api/**` sem `/v1`, `contaDestino` como string única em vez de objeto estruturado,
> polling sempre via HTTP 200 com `retryAfterSegundos` no corpo em vez de 204 + header `Retry-After`, sem campo de
> `consentimento`, agenda consultada por `beneficiarioId` em vez de `autorizacaoId`). O frontend em `solution-react/`
> já integra com o contrato real — ver os controllers em
> `solution-backend/src/main/java/com/ulisses/teste/solution/controller/` e `src/features/portabilidade/http-service.ts`
> neste repositório. O conteúdo abaixo é mantido como registro histórico da proposta inicial.

Este documento propõe os endpoints que o backend Java/BFF deve expor para atender ao fluxo de portabilidade do frontend. As rotas abaixo são uma proposta de contrato para o BFF; o simulador HTTP fornecido para o desafio é um serviço separado, chamado pelo backend quando aplicável.

## Mapeamento das chamadas

| Ação na aplicação | Chamada atual do frontend | Endpoint sugerido para o BFF |
| --- | --- | --- |
| Registrar autorização | `POST /autorizacoes` | `POST /api/v1/autorizacoes` |
| Buscar parcelas | `GET /beneficiarios/{id}/agenda` | `GET /api/v1/autorizacoes/{autorizacaoId}/agenda` |
| Solicitar portabilidade | `POST /operacoes-portabilidade` | `POST /api/v1/portabilidades` |
| Consultar resultado | `GET /operacoes-portabilidade/{protocolo}` | `GET /api/v1/portabilidades/{protocolo}` |

## Endpoints necessários

### 1. Registrar autorização

`POST /api/v1/autorizacoes`

O backend deve registrar o consentimento e o horário do registro.

**Requisição:**

```json
{
  "beneficiarioId": "BEN001",
  "convenioId": "CONV01",
  "consentimento": true
}
```

**Resposta:** `201 Created`

```json
{
  "autorizacaoId": "uuid",
  "status": "AUTORIZADA"
}
```

**Ajuste necessário no frontend:** a tela exige a marcação do consentimento, mas atualmente não envia esse valor ao serviço. O cliente HTTP deve incluir `consentimento: true` no pedido.

### 2. Consultar agenda de parcelas autorizada

`GET /api/v1/autorizacoes/{autorizacaoId}/agenda`

Associar a consulta a uma autorização permite ao backend verificar que ela pertence ao beneficiário e convênio corretos.

**Resposta:** `200 OK`

```json
[
  {
    "parcelaId": "P001",
    "convenioId": "CONV01",
    "valor": 150.0,
    "dataDesconto": "2026-01-10",
    "status": "ABERTA"
  }
]
```

O status deve permitir que o frontend identifique as parcelas elegíveis para seleção.

**Ajuste necessário no frontend:** atualmente a agenda é consultada apenas pelo identificador do beneficiário. O cliente deve enviar o `autorizacaoId` retornado pelo endpoint de autorização.

### 3. Criar solicitação de portabilidade

`POST /api/v1/portabilidades`

Enviar uma chave de idempotência no cabeçalho:

```http
Idempotency-Key: <uuid>
```

**Requisição:**

```json
{
  "autorizacaoId": "uuid",
  "beneficiarioId": "BEN001",
  "parcelaIds": ["P001", "P002"],
  "contaDestino": {
    "banco": "001",
    "agencia": "0001",
    "conta": "12345-6",
    "tipo": "CORRENTE"
  }
}
```

**Resposta:** `202 Accepted`

```json
{
  "protocolo": "uuid",
  "status": "PENDENTE",
  "retryAfter": 2
}
```

O backend deve validar a autorização, a elegibilidade das parcelas e a conta de destino. Não deve confiar em valor ou status calculado pelo navegador. Repetir uma solicitação com a mesma chave e o mesmo conteúdo não deve criar uma segunda operação.

**Ajuste necessário no frontend:** a interface coleta parcelas, conta e chave, mas o adaptador HTTP atual encaminha somente `beneficiarioId` no pedido de criação. O cliente deve transmitir todos os campos acima e a chave de idempotência.

### 4. Consultar o resultado da operação

`GET /api/v1/portabilidades/{protocolo}`

Para compatibilidade com o comportamento atual do frontend, enquanto a operação estiver pendente, retornar `204 No Content` com o intervalo de nova consulta:

```http
HTTP/1.1 204 No Content
Retry-After: 2
```

Quando a operação for concluída, retornar `200 OK`.

**Exemplo de rejeição:**

```json
{
  "status": "REJEITADA",
  "motivoRejeicao": "Beneficiário atingiu o limite de margem consignável"
}
```

**Exemplo de confirmação:**

```json
{
  "status": "CONFIRMADA",
  "motivoRejeicao": null
}
```

O frontend já consulta operações pendentes automaticamente e oferece atualização manual. Um protocolo inexistente pode retornar `404 Not Found`.

## Endpoint opcional: histórico de operações

A lista “Operações nesta sessão” é atualmente mantida apenas em memória. Para manter o histórico após recarregar ou acessar a aplicação em outro dispositivo, pode-se acrescentar:

`GET /api/v1/portabilidades?beneficiarioId=BEN001`

Essa rota não é necessária para o fluxo mínimo de autorização, solicitação e acompanhamento, mas exige alteração no frontend para carregar a lista do backend.

## Integração com o simulador do case

As rotas do mock — `POST /autorizacoes`, `GET /beneficiarios/{id}/agenda`, `POST /operacoes-portabilidade` e `GET /operacoes-portabilidade/{protocolo}` — pertencem à Central simulada e são separadas das rotas propostas para o BFF.

O BFF pode orquestrar chamadas ao simulador quando aplicável. Porém, o contrato atual do mock não recebe parcelas, conta de destino ou chave de idempotência na criação. Esses dados precisam ser tratados pelo backend Java conforme os requisitos do case; não se deve presumir que o mock já os suporta.

## Formato de erros

As respostas de erro podem usar o formato que o frontend já interpreta:

```json
{
  "erro": "Mensagem clara para o usuário"
}
```

Status HTTP sugeridos:

- `400 Bad Request` para dados inválidos;
- `404 Not Found` para autorização, parcela ou protocolo inexistente;
- `409 Conflict` para conflito de idempotência ou estado incompatível;
- `502 Bad Gateway` ou `503 Service Unavailable` para indisponibilidade da integração com a Central.
