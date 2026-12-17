# 137 — Sessão em falha passageira (front)

**Tamanho:** M · **Status:** implementado, falta conferir na HML · **Data:** 2026-12-17

## Problema

"Sua sessão expirou" aparecia com a sessão viva, e a tela às vezes ia para o login (visto na verificação da spec 136).

- `getCurrentUserFn` tratava qualquer falha ao consultar o usuário como sessão encerrada.
- `refresh-session` apagava a sessão em qualquer erro, até queda de rede e limite de requisições (429).
- Cada server function consultava `/auth/me` antes da chamada real. O core-api limita por IP (padrão de 200 por minuto), e
  todos os usuários do web saem pelo mesmo.
- `resolveAccessTokenFn` era uma server function que devolvia o token, ou seja, um endereço que o entregaria ao navegador.

## Regras

- Só a recusa encerra a sessão: 400, 401 ou 403 na renovação e no `/me`, ou sessão ausente no armazenamento do BFF.
- Limite de requisições, rede e 5xx mantêm a sessão. A ação mostra que o serviço está indisponível, e a página oferece
  tentar de novo.
- Server function usa `requestSessionAccess()`, que só existe no servidor. Quem confere o token é o core-api.
- `getCurrentSessionFn` é só para a tela saber quem está conectado.

`tests/architecture/server-fn-session.test.ts` garante as três últimas.

## Fora desta entrega

- O limite continua sendo por IP. Para separar por usuário, o web precisaria repassar o IP e o core-api confiar nele
  (`TRUST_PROXY`).
- `GET /auth/me` ainda roda a cada navegação e a cada link sob o cursor (`defaultPreload: 'intent'`).
- A causa na HML não foi confirmada nos logs do core-api.
