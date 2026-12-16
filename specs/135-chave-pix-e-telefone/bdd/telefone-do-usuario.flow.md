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
  n12["um campo de telefone vazio"]
  n13(["colo #quot;#lt;colado#gt;#quot;"])
  n12 --> n13
  n14[/"o campo mostra #quot;#lt;mostrado#gt;#quot;"/]
  n13 --> n14
  n15[/"o valor informado é #quot;#lt;valor#gt;#quot;"/]
  n14 --> n15
  n16{{"@CT-204 · Código do país no campo de telefone"}}
  n15 --> n16
  n17["um campo com o telefone #quot;(55) 99612-3456#quot;"]
  n18(["digito mais um número"])
  n17 --> n18
  n19[/"o campo continua mostrando #quot;(55) 99612-3456#quot;"/]
  n18 --> n19
  n20{{"@CT-205 · Dígito a mais em telefone do DDD 55"}}
  n19 --> n20
  n21["um usuário cujo telefone gravado é #quot;85 99999-9999 r.2#quot;"]
  n22(["altero só o nome e salvo"])
  n21 --> n22
  n23[/"nada é salvo"/]
  n22 --> n23
  n24[/"o campo do telefone mostra o motivo #quot;telephone-invalid-character#quot;"/]
  n23 --> n24
  n25{{"@CT-206 · Salvar sem corrigir um telefone gravado com letras"}}
  n24 --> n25
  n26["que preenchi o cadastro de um usuário"]
  n27(["o servidor recusa o telefone com o motivo #quot;telephone-unknown-area-code#quot;"])
  n26 --> n27
  n28[/"o campo do telefone mostra esse motivo até eu mudar o número"/]
  n27 --> n28
  n29[/"os outros dados continuam preenchidos"/]
  n28 --> n29
  n30{{"@CT-207 · Telefone recusado pelo servidor"}}
  n29 --> n30
  n31["um usuário sem telefone gravado"]
  n32(["abro o cadastro do usuário"])
  n31 --> n32
  n33[/"não vejo aviso de correção"/]
  n32 --> n33
  n34{{"@CT-208 · Usuário sem telefone gravado"}}
  n33 --> n34
```
