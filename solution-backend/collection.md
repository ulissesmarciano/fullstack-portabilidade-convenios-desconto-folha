{
"info": {
"name": "mock-central.js - Central de Convênios",
"description": "Requisições para o simulador da Central de Convênios.\n\nVariáveis da collection:\n- baseUrl: endereço do servidor\n- protocolo: preenchida automaticamente pelos POSTs de portabilidade que retornam 202 (pasta 3)\n- protocoloFluxo: usada somente no fluxo ponta a ponta",
"schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
},
"variable": [
{
"key": "baseUrl",
"value": "http://localhost:4000"
},
{
"key": "protocolo",
"value": ""
},
{
"key": "protocoloFluxo",
"value": ""
}
],
"item": [
{
"name": "1. Autorizações",
"item": [
{
"name": "Criar autorização",
"request": {
"method": "POST",
"header": [
{
"key": "Content-Type",
"value": "application/json"
}
],
"body": {
"mode": "raw",
"raw": "{\"beneficiarioId\": \"BEN001\", \"convenioId\": \"CONV01\"}",
"options": {
"raw": {
"language": "json"
}
}
},
"url": "{{baseUrl}}/autorizacoes",
"description": "Esperado: 201 { \"autorizacaoId\": \"<uuid>\" }"
},
"event": [
{
"listen": "test",
"script": {
"type": "text/javascript",
"exec": [
"pm.test('Status 201', () => pm.response.to.have.status(201));",
"pm.test('Retorna autorizacaoId', () => pm.expect(pm.response.json().autorizacaoId).to.be.a('string'));"
]
}
}
]
}
]
},
{
"name": "2. Agenda do beneficiário",
"item": [
{
"name": "Agenda - BEN001",
"request": {
"method": "GET",
"header": [],
"url": "{{baseUrl}}/beneficiarios/BEN001/agenda",
"description": "Esperado: 200 com o array de parcelas de BEN001"
},
"event": [
{
"listen": "test",
"script": {
"type": "text/javascript",
"exec": [
"pm.test('Status 200', () => pm.response.to.have.status(200));",
"pm.test('Retorna um array', () => pm.expect(pm.response.json()).to.be.an('array'));"
]
}
}
]
},
{
"name": "Agenda - beneficiário inexistente (BEN999)",
"request": {
"method": "GET",
"header": [],
"url": "{{baseUrl}}/beneficiarios/BEN999/agenda",
"description": "Esperado: array vazio"
},
"event": [
{
"listen": "test",
"script": {
"type": "text/javascript",
"exec": [
"pm.test('Retorna array vazio', () => pm.expect(pm.response.json()).to.be.an('array').that.is.empty);"
]
}
}
]
}
]
},
{
"name": "3. Operações de portabilidade",
"item": [
{
"name": "Criar - fluxo normal (BEN001)",
"request": {
"method": "POST",
"header": [
{
"key": "Content-Type",
"value": "application/json"
}
],
"body": {
"mode": "raw",
"raw": "{\"beneficiarioId\": \"BEN001\"}",
"options": {
"raw": {
"language": "json"
}
}
},
"url": "{{baseUrl}}/operacoes-portabilidade",
"description": "Esperado: 202 { \"protocolo\": \"<uuid>\" }. Confirma após 5s."
},
"event": [
{
"listen": "test",
"script": {
"type": "text/javascript",
"exec": [
"pm.test('Status 202', () => pm.response.to.have.status(202));",
"if (pm.response.code === 202) {",
"    pm.collectionVariables.set('protocolo', pm.response.json().protocolo);",
"}"
]
}
}
]
},
{
"name": "Criar - rejeição simulada (BEN002)",
"request": {
"method": "POST",
"header": [
{
"key": "Content-Type",
"value": "application/json"
}
],
"body": {
"mode": "raw",
"raw": "{\"beneficiarioId\": \"BEN002\"}",
"options": {
"raw": {
"language": "json"
}
}
},
"url": "{{baseUrl}}/operacoes-portabilidade",
"description": "Esperado: 202 { \"protocolo\": \"<uuid>\" }. A consulta posterior retorna REJEITADA."
},
"event": [
{
"listen": "test",
"script": {
"type": "text/javascript",
"exec": [
"pm.test('Status 202', () => pm.response.to.have.status(202));",
"if (pm.response.code === 202) {",
"    pm.collectionVariables.set('protocolo', pm.response.json().protocolo);",
"}"
]
}
}
]
},
{
"name": "Criar - indisponibilidade simulada (BEN_ERRO)",
"request": {
"method": "POST",
"header": [
{
"key": "Content-Type",
"value": "application/json"
}
],
"body": {
"mode": "raw",
"raw": "{\"beneficiarioId\": \"BEN_ERRO\"}",
"options": {
"raw": {
"language": "json"
}
}
},
"url": "{{baseUrl}}/operacoes-portabilidade",
"description": "Esperado: 503 { \"erro\": \"Central indisponível no momento (simulado). Tente novamente.\" }"
},
"event": [
{
"listen": "test",
"script": {
"type": "text/javascript",
"exec": [
"pm.test('Status 503', () => pm.response.to.have.status(503));",
"pm.test('Retorna mensagem de erro', () => pm.expect(pm.response.json().erro).to.eql('Central indisponível no momento (simulado). Tente novamente.'));"
]
}
}
]
},
{
"name": "Consultar - pendente (antes de 5s)",
"request": {
"method": "GET",
"header": [],
"url": "{{baseUrl}}/operacoes-portabilidade/{{protocolo}}",
"description": "Executar logo após um POST. Esperado: 204 sem corpo, com Retry-After: 2"
},
"event": [
{
"listen": "test",
"script": {
"type": "text/javascript",
"exec": [
"pm.test('Status 204', () => pm.response.to.have.status(204));",
"pm.test('Header Retry-After = 2', () => pm.expect(pm.response.headers.get('Retry-After')).to.eql('2'));"
]
}
}
]
},
{
"name": "Consultar - resolvida (aguarda 6s)",
"request": {
"method": "GET",
"header": [],
"url": "{{baseUrl}}/operacoes-portabilidade/{{protocolo}}",
"description": "Esperado: 200 { \"status\": \"CONFIRMADA\", \"motivoRejeicao\": null }, ou REJEITADA se o protocolo veio de BEN002"
},
"event": [
{
"listen": "prerequest",
"script": {
"type": "text/javascript",
"exec": [
"setTimeout(() => {}, 6000);"
]
}
},
{
"listen": "test",
"script": {
"type": "text/javascript",
"exec": [
"pm.test('Status 200', () => pm.response.to.have.status(200));",
"pm.test('Operação resolvida', () => pm.expect(pm.response.json().status).to.be.oneOf(['CONFIRMADA', 'REJEITADA']));"
]
}
}
]
},
{
"name": "Consultar - protocolo inexistente",
"request": {
"method": "GET",
"header": [],
"url": "{{baseUrl}}/operacoes-portabilidade/protocolo-invalido",
"description": "Esperado: 404 { \"erro\": \"Protocolo não encontrado\" }"
},
"event": [
{
"listen": "test",
"script": {
"type": "text/javascript",
"exec": [
"pm.test('Status 404', () => pm.response.to.have.status(404));",
"pm.test('Retorna mensagem de erro', () => pm.expect(pm.response.json().erro).to.eql('Protocolo não encontrado'));"
]
}
}
]
}
]
},
{
"name": "4. Fluxo ponta a ponta (BEN002)",
"item": [
{
"name": "Passo 1 - Criar operação",
"request": {
"method": "POST",
"header": [
{
"key": "Content-Type",
"value": "application/json"
}
],
"body": {
"mode": "raw",
"raw": "{\"beneficiarioId\": \"BEN002\"}",
"options": {
"raw": {
"language": "json"
}
}
},
"url": "{{baseUrl}}/operacoes-portabilidade"
},
"event": [
{
"listen": "prerequest",
"script": {
"type": "text/javascript",
"exec": [
"pm.collectionVariables.set('protocoloFluxo', '');"
]
}
},
{
"listen": "test",
"script": {
"type": "text/javascript",
"exec": [
"pm.test('Status 202', () => pm.response.to.have.status(202));",
"if (pm.response.code === 202) {",
"    pm.collectionVariables.set('protocoloFluxo', pm.response.json().protocolo);",
"}"
]
}
}
]
},
{
"name": "Passo 2 - Consultar após 6s",
"request": {
"method": "GET",
"header": [],
"url": "{{baseUrl}}/operacoes-portabilidade/{{protocoloFluxo}}"
},
"event": [
{
"listen": "prerequest",
"script": {
"type": "text/javascript",
"exec": [
"setTimeout(() => {}, 6000);"
]
}
},
{
"listen": "test",
"script": {
"type": "text/javascript",
"exec": [
"pm.test('Status 200', () => pm.response.to.have.status(200));",
"pm.test('Operação REJEITADA', () => pm.expect(pm.response.json().status).to.eql('REJEITADA'));"
]
}
}
]
}
]
}
]
}