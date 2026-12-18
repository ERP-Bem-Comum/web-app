# Sessão durante uma falha passageira

Gerado de `sessao.feature` por `pnpm bdd:flow`. Não editar à mão.

```mermaid
flowchart TD
  n1["que o meu acesso venceu e a sessão ainda vale"]
  n2["que o servidor está fora do ar ou recusa por excesso de requisições"]
  n1 --> n2
  n3(["faço uma ação"])
  n2 --> n3
  n4[/"vejo que o serviço está indisponível"/]
  n3 --> n4
  n5[/"continuo conectado"/]
  n4 --> n5
  n6{{"@CT-001 · A renovação falha por um momento"}}
  n5 --> n6
  n7["que a minha sessão foi encerrada no servidor"]
  n8(["faço uma ação"])
  n7 --> n8
  n9[/"vejo que a sessão expirou"/]
  n8 --> n9
  n10[/"preciso entrar de novo"/]
  n9 --> n10
  n11{{"@CT-002 · O servidor recusa a sessão"}}
  n10 --> n11
  n12["que estou conectado"]
  n13["que o servidor está fora do ar ou recusa por excesso de requisições"]
  n12 --> n13
  n14(["abro uma página"])
  n13 --> n14
  n15[/"vejo que não foi possível abrir a página e posso tentar de novo"/]
  n14 --> n15
  n16[/"não sou mandado para o login"/]
  n15 --> n16
  n17{{"@CT-003 · Abrir uma página durante a falha"}}
  n16 --> n17
  n18(["faço uma ação"])
  n12 --> n18
  n19[/"a tela não consulta o meu usuário antes dela"/]
  n18 --> n19
  n20{{"@CT-004 · Uma ação faz uma só requisição ao servidor"}}
  n19 --> n20
  n21(["o navegador chama qualquer função do servidor"])
  n22[/"a resposta não traz o token de acesso"/]
  n21 --> n22
  n23{{"@CT-005 · O token não chega ao navegador"}}
  n22 --> n23
```
