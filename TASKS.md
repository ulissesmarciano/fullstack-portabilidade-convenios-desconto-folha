# Tasks — Desafio Técnico Fullstack (React + Java)
## Plataforma de Portabilidade de Convênios de Desconto em Folha

> Baseado no PDF do desafio e no simulador `mock-central.js`.
> Estado atual do repo: backend Spring Boot (web + data-jpa + postgres) só com o esqueleto gerado pelo Initializr, sem domínio/endpoints ainda; sem frontend ainda.

---

## 0. Setup do projeto

- [ ] Subir o `mock-central.js` (`node mock-central.js`, porta `4000`) e validar as 4 rotas com os exemplos de `curls.md`
- [ ] Subir o Postgres via `docker-compose.yml` (`docker compose up -d`) e confirmar conexão
- [ ] Definir `application.properties`/`application.yml` com datasource, porta do backend (ex.: `8080`) e URL base da Central (`http://localhost:4000`) via `application.properties` + variável de ambiente
- [ ] Criar projeto frontend React (Vite + TypeScript recomendado) em `/frontend` ou repositório irmão dentro do mesmo repo
- [ ] Configurar CORS no backend para liberar o frontend local

---

## 1. Modelagem de domínio (backend)

- [ ] Entidade/registro `Beneficiario` (id externo, nome opcional, flag de autorização)
- [ ] Entidade `Autorizacao` (id, beneficiarioId, autorizacaoId recebido da Central, dataHora, status)
- [ ] Entidade `Parcela` (parcelaId, convenioId, valor, dataDesconto, status) — espelha o retorno da agenda, não precisa persistir se só for exibição, mas persistir ajuda a montar a trilha de auditoria
- [ ] Entidade `OperacaoPortabilidade` (id interno, protocolo da Central, beneficiarioId, lista de parcelas selecionadas, contaDestino, status interno `PENDENTE/CONFIRMADA/REJEITADA/ERRO`, motivoRejeicao, timestamps de criação/atualização)
- [ ] (Diferencial) Entidade `EventoOperacao` para histórico/trilha de auditoria (status anterior → novo, timestamp, origem do evento)
- [ ] Migrations (Flyway/Liquibase ou `ddl-auto` documentado) para as tabelas acima

---

## 2. Cliente HTTP para a Central de Convênios

- [ ] Criar client (RestClient/RestTemplate/WebClient) isolado em camada de integração, com `baseUrl` configurável
- [ ] Método `POST /autorizacoes` → capturar `autorizacaoId`
- [ ] Método `GET /beneficiarios/{id}/agenda` → mapear lista de parcelas
- [ ] Método `POST /operacoes-portabilidade` → enviar `beneficiarioId` (+ demais dados) e capturar `protocolo` (202) ou erro (503)
- [ ] Método `GET /operacoes-portabilidade/{protocolo}` → tratar os 3 casos: `404` (não encontrado), `204` + `Retry-After` (pendente), `200` (resolvida: `CONFIRMADA`/`REJEITADA`)
- [ ] Tratamento de timeout/conexão recusada (Central fora do ar) sem derrubar a aplicação
- [ ] Tratamento específico do cenário `BEN_ERRO` (503) com mensagem amigável propagada ao frontend

---

## 3. Endpoints do backend (API própria, consumida pelo frontend)

1. [ ] `POST /api/autorizacoes` — registra opt-in do beneficiário (chama a Central e persiste localmente)
2. [ ] `GET /api/beneficiarios/{id}/agenda` — consulta agenda (via Central) e retorna parcelas elegíveis (ex.: filtrar só `status: ABERTA`)
3. [ ] `POST /api/operacoes-portabilidade` — recebe `beneficiarioId`, `parcelaIds[]`, `contaDestino`; valida que o beneficiário está autorizado; chama a Central; persiste operação como `PENDENTE`
4. [ ] `GET /api/operacoes-portabilidade/{id}` — retorna status atual da operação (consultando a Central se ainda pendente, ou direto do banco se já resolvida — decidir estratégia de cache/atualização)
5. [ ] Padronizar formato de erro (ex.: `{ erro, codigo }`) para o frontend tratar de forma uniforme

---

## 4. Requisitos não-funcionais (backend)

- [ ] **Idempotência**: impedir que duplo clique / retry de rede crie duas operações para a mesma intenção
  - [ ] Decidir estratégia (ex.: chave de idempotência enviada pelo frontend, ou constraint única por `beneficiarioId + parcelaIds + janela de tempo`, ou lock otimista)
  - [ ] Documentar a decisão no README (a vaga pede isso explicitamente)
- [ ] Tratamento explícito e centralizado de erros de integração (`@ControllerAdvice`/`ExceptionHandler`) para erros da Central (503, timeout, 404)
- [ ] Logs estruturados dos eventos de integração (chamada → resposta → status)
- [ ] Separar camadas (controller / service / client / repository) para organização e manutenção
- [ ] (Diferencial) Assinatura/HMAC simples nas mensagens enviadas à Central, simulando verificação de integridade

---

## 5. Testes automatizados (backend)

- [ ] Testes unitários do client da Central (mock do `mock-central.js` com WireMock ou stub HTTP)
- [ ] Teste do fluxo feliz completo: opt-in → agenda → iniciar portabilidade → polling até `CONFIRMADA`
- [ ] Teste do fluxo de rejeição (`BEN002`) → status final `REJEITADA` com `motivoRejeicao`
- [ ] Teste do cenário de indisponibilidade (`BEN_ERRO`) → erro tratado e propagado corretamente (não deve estourar 500 genérico)
- [ ] Teste de idempotência (reenvio da mesma solicitação não duplica operação)
- [ ] (Diferencial) Teste cobrindo o cenário de erro de forma mais ampla (timeouts, Central fora do ar)

---

## 6. Frontend (React)

- [ ] Tela/fluxo de opt-in do beneficiário (captura simples da autorização)
- [ ] Tela de consulta da agenda: input de `beneficiarioId`, listagem de parcelas com valor, data de desconto e status
- [ ] Seleção (checkbox/multi-select) das parcelas elegíveis para portabilidade
- [ ] Formulário para iniciar a portabilidade (parcelas selecionadas + conta de recebimento de destino)
- [ ] Tela/estado de acompanhamento da operação:
  - [ ] Estado de loading enquanto `PENDENTE`
  - [ ] Estratégia de atualização (polling automático com intervalo, ou botão "Atualizar") — decidir e documentar
  - [ ] Exibição clara do resultado final (`CONFIRMADA` com sucesso / `REJEITADA` com motivo)
- [ ] Exibição amigável de erros (ex.: Central indisponível, beneficiário não autorizado, parcela inválida)
- [ ] Estado de carregamento/disabled nos botões para evitar duplo clique (reforça a idempotência também no cliente)
- [ ] Testes de componente/integração cobrindo pelo menos o fluxo principal (React Testing Library)

---

## 7. Documentação e entrega

- [ ] Criar repositório público no GitHub com a solução
- [ ] README com:
  - [ ] Instruções de execução (backend, frontend e simulador `mock-central.js`)
  - [ ] Decisões técnicas tomadas e por quê (ex.: estratégia de idempotência, estratégia de polling, escolhas de escopo)
  - [ ] Bibliotecas externas utilizadas e justificativas
  - [ ] Como IA foi usada no processo (prompts, revisão, geração de testes etc.)
  - [ ] O que ficou de fora por falta de tempo e o que seria o próximo passo
- [ ] Revisar se a entrega está "menor, mais clara e bem explicada" em vez de tentar cobrir tudo às pressas (conforme orientação do próprio desafio)

---

## 8. Diferenciais (opcional, bônus — fazer só se sobrar tempo)

- [ ] HMAC (ou mecanismo simples equivalente) para verificação de integridade das mensagens enviadas à Central
- [ ] Histórico/trilha de eventos por operação (quando foi solicitada, quando mudou de status)
- [ ] Testes cobrindo cenários de erro (`BEN_ERRO`) além do fluxo feliz
- [ ] Melhorias de UX adicionais (ex.: feedback visual de progresso, acessibilidade, validações de formulário)

---

### Cenários de teste prontos no simulador (usar para validar manualmente)

| `beneficiarioId` | Resultado esperado |
|---|---|
| `BEN001` | Agenda com 2 parcelas; operação **confirmada** após ~5s |
| `BEN002` | Agenda com 1 parcela; operação **rejeitada** após ~5s |
| `BEN_ERRO` | Central responde **503** imediatamente (teste de tratamento de erro) |
