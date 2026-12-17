# 136 — Ciclo de vida do rascunho na tela Lançar Documento (front)

**Tamanho:** M · **Status:** na HML, com 19 dos 26 cenários conferidos · **Data:** 2026-12-17
**Backend:** core-api #1151, na `dev` em `ec29fef1` e publicado na HML. Precisa estar publicado antes deste front.

## Problema

A tela gravava rascunho sempre com `POST /financial/documents`. Por isso:

- salvar ou concluir um rascunho reaberto criava outro documento, e o rascunho original continuava na lista;
- reabrir perdia série, retenções, CBS/IBS, descontos, juros, conta-débito, aprovador e categorização;
- as recusas chegavam como "Conflito ao processar a solicitação", sem o motivo.

O detalhe já trazia quase tudo: o BFF descartava os campos ao traduzir a resposta, e a tela esvaziava de propósito a
categorização do rascunho.

## Decisões (Gabriel, 2026-12-17)

1. **Nota já lançada no arquivo:** a tela consulta `GET /documents/duplicate-check` depois da leitura local. Não volta a
   chamar `POST /documents/ingest`, que cria um rascunho a cada arquivo (ADR-0021).
2. **Recusa:** faixa no topo, com uma ação. O que foi digitado continua na tela. Só "Carregar versão atual" descarta, e o
   texto da faixa diz isso.

## Regras da tela

- **O formulário vai inteiro.** O core-api apaga o que não vier. O que a tela não mostra separado volta como estava:
  desconto na fonte e multa (somados a "Descontos" e "Juros / Multa"), ICMS, IPI, PIS e COFINS de registro, e a base e a
  alíquota de imposto cujo valor não mudou.
- **A versão aberta é congelada.** O documento não é atualizado sozinho, nem ao voltar à aba: uma versão nova com os campos
  antigos apagaria o trabalho do colega sem aviso.
- **O contrato só preenche a categorização quando muda.** O contrato já salvo no documento não a sobrescreve.
- **Conta-débito encerrada** aparece como "(encerrada)" só no documento que já a tinha.
- **Excluir na lista** mostra o motivo no topo, um por documento, e fecha a janela de confirmação.

## Limites conhecidos

- O core-api guarda PIS, COFINS e CSLL retidos como um só valor (CSRF). Ao reabrir, o total aparece no campo do PIS. A
  soma e os títulos continuam certos; a divisão entre os três se perde.
- Um rascunho reaberto não recebe comprovante: `PUT /:id/draft` e `POST /:id/submit` não aceitam arquivo. A tela avisa.
  Comprovante salvo na criação continua no documento. Falta uma rota no core-api.
- Fornecedor inativado continua no documento, mas a tela não mostra o nome dele.
- Chave de acesso incompleta não é salva no rascunho: o core-api a recusa.
- Contrato que deixou de estar "Em Andamento" continua no documento, mas não aparece no seletor.

## Padrões

| Onde                                   | Padrão                         | Responsabilidade                                     |
| -------------------------------------- | ------------------------------ | ---------------------------------------------------- |
| `server/.../write-rejection.mapper.ts` | Anticorruption Layer           | traduzir a recusa do core-api em `WriteRejection`    |
| `document-writer.mutation.ts`          | Strategy                       | como gravar em cada modo da tela                     |
| `document-payload.view.ts`             | função pura                    | montar o formulário inteiro sem perder o que existia |
| `contract-link.view.ts`                | função pura                    | decidir qual é o contrato e se ele preenche campos   |
| `opened-document.binding.ts`           | Optimistic Lock (lado cliente) | manter a versão em que o documento foi aberto        |
| `document-notice.view.ts`              | união discriminada             | texto e ação de cada recusa                          |

## Arquivos

- `bdd/rascunho.feature`: cenários da tela.
- `verificacao-hml.md`: o que a HML fazia **antes** desta implementação e, na segunda rodada, depois dela.
- `tests/contracts/core-api/draft-lifecycle.feature`: cópia sem alteração do `.feature` do core-api.
- `tests/modules/financial/client/document-create/draft/` e
  `tests/modules/financial/server/adapters/core-api/document-write.test.ts`: testes dos cenários.
