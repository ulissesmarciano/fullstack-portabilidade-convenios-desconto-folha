# Exemplos de cURL — mock-central.js

Exemplos de requisições `curl` para cada rota do simulador da Central de Convênios (assumindo o servidor rodando em `http://localhost:4000`).

## 1. `POST /autorizacoes`

```bash
curl -i -X POST http://localhost:4000/autorizacoes \
  -H "Content-Type: application/json" \
  -d '{"beneficiarioId": "BEN001", "convenioId": "CONV01"}'
```

Resposta esperada: `201` `{ "autorizacaoId": "<uuid>" }`

## 2. `GET /beneficiarios/:id/agenda`

```bash
curl -i http://localhost:4000/beneficiarios/BEN001/agenda
```

Resposta esperada: `200` com o array de parcelas de `BEN001`.

Caso com beneficiário inexistente (retorna array vazio):

```bash
curl -i http://localhost:4000/beneficiarios/BEN999/agenda
```

## 3. `POST /operacoes-portabilidade`

**Fluxo normal (vai confirmar depois de 5s):**

```bash
curl -i -X POST http://localhost:4000/operacoes-portabilidade \
  -H "Content-Type: application/json" \
  -d '{"beneficiarioId": "BEN001"}'
```

Resposta: `202` `{ "protocolo": "<uuid>" }`

**Cenário de rejeição simulada (`BEN002`):**

```bash
curl -i -X POST http://localhost:4000/operacoes-portabilidade \
  -H "Content-Type: application/json" \
  -d '{"beneficiarioId": "BEN002"}'
```

Resposta: `202` `{ "protocolo": "<uuid>" }` (mas ao consultar depois, virá `REJEITADA`)

**Cenário de indisponibilidade simulada (`BEN_ERRO`):**

```bash
curl -i -X POST http://localhost:4000/operacoes-portabilidade \
  -H "Content-Type: application/json" \
  -d '{"beneficiarioId": "BEN_ERRO"}'
```

Resposta: `503` `{ "erro": "Central indisponível no momento (simulado). Tente novamente." }`

## 4. `GET /operacoes-portabilidade/:protocolo`

Use o `protocolo` retornado no passo 3.

**Logo após criar (ainda pendente, antes de 5s):**

```bash
curl -i http://localhost:4000/operacoes-portabilidade/<protocolo>
```

Resposta: `204` sem corpo, header `Retry-After: 2`

**Depois de 5s (resolvida):**

```bash
sleep 6 && curl -i http://localhost:4000/operacoes-portabilidade/<protocolo>
```

Resposta: `200` `{ "status": "CONFIRMADA", "motivoRejeicao": null }` (ou `REJEITADA` se o protocolo veio de um `BEN002`)

**Protocolo inexistente:**

```bash
curl -i http://localhost:4000/operacoes-portabilidade/protocolo-invalido
```

Resposta: `404` `{ "erro": "Protocolo não encontrado" }`

## Exemplo de fluxo completo (ponta a ponta) usando `BEN002`

```bash
PROTOCOLO=$(curl -s -X POST http://localhost:4000/operacoes-portabilidade \
  -H "Content-Type: application/json" \
  -d '{"beneficiarioId": "BEN002"}' | grep -o '"protocolo":"[^"]*"' | cut -d'"' -f4)

echo "Protocolo: $PROTOCOLO"
sleep 6
curl -i http://localhost:4000/operacoes-portabilidade/$PROTOCOLO
```
