# Telefone do usuário

Gerado de `telefone-do-usuario.feature` por `pnpm bdd:flow`. Não editar à mão.

```mermaid
flowchart TD
  n1["que estou editando o telefone de um usuário"]
  n2(["informo o telefone #quot;#lt;telefone#gt;#quot; e salvo"])
  n1 --> n2
  n3[/"o telefone registrado é #quot;#lt;registrado#gt;#quot;"/]
  n2 --> n3
  n4{{"@CT-201 · Telefone aceito"}}
  n3 --> n4
  n5[/"o telefone não é salvo"/]
  n2 --> n5
  n6[/"o campo do telefone mostra o motivo #quot;#lt;motivo#gt;#quot;"/]
  n5 --> n6
  n7{{"@CT-202 · Telefone recusado com o motivo"}}
  n6 --> n7
  n8["um usuário cujo telefone gravado não é mais aceito"]
  n9(["abro o cadastro do usuário"])
  n8 --> n9
  n10[/"vejo um aviso com o que está errado e como corrigir"/]
  n9 --> n10
  n11{{"@CT-203 · Telefone antigo fora da regra atual"}}
  n10 --> n11
```
