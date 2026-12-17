# 136 — Ciclo de vida do rascunho na tela Lançar Documento (front)

**Tamanho:** M · **Status:** cenários e testes escritos, implementação não começou · **Data:** 2026-12-17
**Backend:** core-api #1151, na `dev` em `ec29fef1` e publicado na HML.

## Problema

A tela grava rascunho sempre com `POST /financial/documents`. Não usa `PUT /:id/draft` nem `POST /:id/submit`. Por isso:

- salvar ou concluir um rascunho reaberto cria outro documento, e o rascunho original continua na lista;
- reabrir perde série, retenções, CBS/IBS, descontos, juros, conta-débito, aprovador e categorização;
- as recusas chegam como "Conflito ao processar a solicitação", sem o motivo.

## Arquivos

- `bdd/rascunho.feature`: cenários da tela. `@pendente` marca o que ela ainda não faz.
- `verificacao-hml.md`: esperado e observado na HML, situação por situação.
- `tests/contracts/core-api/draft-lifecycle.feature`: cópia sem alteração do `.feature` do core-api.
- `tests/modules/financial/client/document-create/draft/`: testes dos cenários.

## Como os pendentes viram verdes

Os cenários pendentes que já têm teste usam `it.fails`: o gate passa enquanto o comportamento falta e fica vermelho
quando ele passa a existir. Ao implementar, trocar `it.fails` por `it` e tirar o `@pendente` do cenário. Os pendentes
CT-101, CT-102, CT-103, CT-403 e CT-404 ainda não têm teste, porque dependem de definir como a tela mostra o aviso e a
recusa.

## A decidir

1. Texto e lugar de cada recusa (alterado por outro, já concluído, excluído, nota já lançada, conta encerrada).
2. Se enviar um arquivo volta a chamar `POST /documents/ingest`, que cria o rascunho e devolve o aviso de nota já
   lançada. Hoje a tela só lê o arquivo no navegador.
