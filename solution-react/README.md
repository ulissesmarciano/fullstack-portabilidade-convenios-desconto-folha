# Central de Convênios — Frontend

Aplicação demonstrativa para o fluxo de portabilidade de parcelas de convênios com desconto em folha. O frontend permite registrar o consentimento na interface, consultar a agenda de parcelas, escolher parcelas abertas, informar uma conta de destino e acompanhar o resultado de uma solicitação.

> **Escopo atual:** a aplicação integra com o backend Java (`solution-backend/`, repositório irmão), que por sua vez se conecta ao simulador HTTP da Central (`mock-central.js`) fornecido para o desafio. A maior parte das informações coletadas na interface (parcelas selecionadas, conta de destino, chave de idempotência) já é encaminhada ao backend; o consentimento marcado no checkbox ainda não é persistido, pois a API do backend não tem esse campo hoje. Esses pontos estão detalhados em [Requisitos do desafio](#requisitos-do-desafio).

## Requisitos

- Node.js compatível com as versões especificadas em `package.json` e npm.
- Dependências instaladas com `npm install`.

## Executar localmente

Este frontend não fala mais diretamente com o simulador — ele consome a API do backend Java (`solution-backend/`,
repositório irmão), que por sua vez chama o simulador. Suba, nesta ordem, em terminais separados:

```bash
# 1. Banco de dados do backend (dentro de solution-backend/)
docker compose up -d

# 2. Simulador da Central de Convênios — porta 4000 (comando executado em solution-backend/)
node ../mock-central.js

# 3. Backend Java — porta 8081 (dentro de solution-backend/)
./mvnw spring-boot:run

# 4. Frontend — porta 8080 (dentro de solution-react/)
npm run dev
```

Abra `http://localhost:8080`. O frontend chama o backend em `http://localhost:8081/api` por padrão (configurado em
`.env`, variável `VITE_CENTRAL_URL`), e o backend libera essa origem via CORS. Para apontar para outro backend,
edite `VITE_CENTRAL_URL` e reinicie `npm run dev` — o Vite só lê `.env` na inicialização, não via HMR.

Os cenários de teste disponíveis através do simulador (via o backend):

| Beneficiário | Agenda | Resultado da solicitação |
| --- | --- | --- |
| `BEN001` | Duas parcelas abertas de `CONV01` | Confirmação após aproximadamente 5 segundos |
| `BEN002` | Uma parcela aberta de `CONV02` | Rejeição após aproximadamente 5 segundos |
| `BEN_ERRO` | Sem parcelas cadastradas | Erro HTTP 503 ao solicitar a portabilidade |

O formulário inicia preenchido com `BEN001` e `CONV01`.

## Fluxo da aplicação

1. **Autorização:** informa beneficiário e convênio e exige a marcação do consentimento antes de prosseguir.
2. **Parcelas:** consulta e exibe identificador, convênio, data de desconto, valor e status. Somente parcelas abertas podem ser selecionadas; o total é recalculado conforme a seleção.
3. **Conta de destino:** coleta banco, agência, conta e tipo, validando os campos no formulário.
4. **Acompanhamento:** exibe protocolo e estado pendente, confirmado, rejeitado ou com erro de integração. Operações pendentes são consultadas automaticamente conforme o `retryAfterSegundos` informado pelo backend (2 segundos por padrão) e também podem ser atualizadas manualmente.

Na rota `/operacoes`, é possível consultar um protocolo e ver as operações registradas na sessão atual. A lista fica em estado React em memória: não é persistida e é perdida ao recarregar ou fechar a aplicação.

## Requisitos do desafio

| Requisito frontend | Situação e implementação |
| --- | --- |
| Registrar autorização/consentimento do beneficiário | A interface exige o consentimento e envia beneficiário e convênio ao endpoint de autorização do backend Java. **Pendente na integração:** o valor marcado no checkbox ainda não é enviado, pois a API do backend (`AutorizacaoRequest`) não tem um campo de consentimento hoje. |
| Consultar agenda e apresentar parcelas | Implementado: após a autorização, consulta a agenda (via backend Java) e mostra data, valor e status de cada parcela. |
| Selecionar parcelas elegíveis | Implementado na interface: permite selecionar parcelas abertas individualmente ou em conjunto e calcula o total. |
| Informar a conta de destino | Implementado na interface, com campos e validações nativas para banco, agência, conta e tipo; os dados são formatados em texto e enviados ao backend Java (`contaDestino`) na criação da operação. |
| Criar uma solicitação de portabilidade | Implementado: o adaptador HTTP envia `beneficiarioId`, `parcelaIds` e `contaDestino` ao backend Java, que valida a autorização e as parcelas antes de iniciar a portabilidade na Central. |
| Acompanhar processamento assíncrono | Implementado: mostra protocolo e estado pendente; consulta automaticamente operações pendentes usando o `retryAfterSegundos` informado pelo backend e oferece atualização manual. |
| Exibir confirmação, rejeição e motivo | Implementado para os estados e motivos retornados pelo backend, incluindo o estado `ERRO` (falha de integração com a Central, distinto de uma rejeição de negócio). |
| Tratar falhas de integração | Implementado no adaptador HTTP para falha de conexão e respostas HTTP não exitosas; mensagens são apresentadas na tela. Se uma consulta automática falhar, ela é pausada e o usuário pode tentar novamente manualmente. |
| Evitar envios repetidos | A interface bloqueia submissões simultâneas e mantém uma chave de intenção durante a tentativa, enviada ao backend no header `Idempotency-Key`. **Pendente na integração:** o backend ainda não lê esse header nem faz deduplicação — ver "O que ficou de fora" no README do `solution-backend/`. |
| Testes automatizados dos principais fluxos | Implementados com Vitest e Testing Library; veja [Testes e build](#testes-e-build). |

### O que ainda falta após a integração com o backend Java

- **Consentimento:** exigiria um campo novo em `AutorizacaoRequest` no backend para que o checkbox marcado na
  interface vire um registro auditável — hoje não há onde enviá-lo.
- **Idempotência:** o frontend já envia a chave no header `Idempotency-Key`; falta o backend lê-la e fazer a
  deduplicação (constraint única por chave, por exemplo).
- **Histórico entre sessões:** a lista "Operações nesta sessão" continua em memória no navegador; persistir e
  recuperar por `beneficiarioId` exigiria um novo endpoint de consulta no backend.

## Organização do código

- [`src/features/portabilidade/pages/portabilidade-page.tsx`](src/features/portabilidade/pages/portabilidade-page.tsx): fluxo de autorização, seleção, conta e solicitação.
- [`src/features/portabilidade/pages/operacoes-page.tsx`](src/features/portabilidade/pages/operacoes-page.tsx): consulta de protocolos e lista de operações da sessão.
- [`src/features/portabilidade/components/portabilidade-page/`](src/features/portabilidade/components/portabilidade-page/): etapas e componentes específicos do fluxo.
- [`src/features/portabilidade/http-service.ts`](src/features/portabilidade/http-service.ts): adaptador HTTP e tratamento de erros da Central.
- [`src/features/portabilidade/context.tsx`](src/features/portabilidade/context.tsx): estado em memória e atualização das operações pendentes.
- [`src/routes/`](src/routes/): rotas TanStack file-based (`/` e `/operacoes`).

## Decisões técnicas e bibliotecas

- **React 19 e TypeScript:** composição da interface e tipagem dos dados do fluxo.
- **TanStack Start e TanStack Router:** estrutura da aplicação e rotas baseadas em arquivos; o layout compartilhado mantém navegação entre portabilidade e operações.
- **Vite:** servidor de desenvolvimento e build; também hospeda o proxy de desenvolvimento para o simulador.
- **Context API do React:** compartilhamento do estado de operações entre as páginas e atualização de solicitações pendentes. O estado é intencionalmente local à sessão neste protótipo.
- **CSS e Tailwind CSS 4:** tokens e estilos da interface, com regras próprias em `src/styles.css`.
- **Radix Slot e Class Variance Authority:** botão reutilizável com suporte a renderização como filho e variantes tipadas.
- **Lucide React:** ícones da interface.
- **Vitest, Testing Library e jsdom:** testes rápidos dos componentes e fluxos em ambiente DOM simulado.

## Testes e build

```bash
npm test
npm run test:coverage
npm run build
```

`npm run test:coverage` gera o resumo no terminal e relatórios HTML e LCOV em `coverage/`. Os testes cobrem adaptador HTTP, contexto de operações, componentes, páginas e roteamento.

## Uso de inteligência artificial

Ferramentas de IA foram usadas como apoio durante o desenvolvimento e a elaboração desta documentação. As descrições de comportamento e de integração deste README foram conferidas com o código-fonte e os testes do frontend; a integração com o BFF permanece dependente do contrato a ser implementado.
