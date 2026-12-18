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
  n17(["digito #quot;#lt;digitado#gt;#quot; número por número"])
  n12 --> n17
  n18[/"o campo mostra #quot;#lt;mostrado#gt;#quot;"/]
  n17 --> n18
  n19[/"o valor informado é #quot;#lt;valor#gt;#quot;"/]
  n18 --> n19
  n20{{"@CT-209 · Código do país digitado sem o +"}}
  n19 --> n20
  n21(["digito #quot;558599988776#quot; número por número e salvo"])
  n12 --> n21
  n22[/"o campo mostra #quot;(55) 85999-88776#quot;"/]
  n21 --> n22
  n23[/"o campo do telefone mostra o motivo #quot;telephone-invalid-length#quot;"/]
  n22 --> n23
  n24{{"@CT-210 · Número com o código do país ainda incompleto"}}
  n23 --> n24
  n25["um campo com o telefone #quot;(55) 99612-3456#quot;"]
  n26(["digito #quot;7#quot; e salvo"])
  n25 --> n26
  n27[/"o campo mostra #quot;(55) 99612-34567#quot;"/]
  n26 --> n27
  n28[/"o campo do telefone mostra o motivo #quot;telephone-invalid-length#quot;"/]
  n27 --> n28
  n29{{"@CT-205 · Dígito a mais em telefone do DDD 55"}}
  n28 --> n29
  n30["um usuário cujo telefone gravado é #quot;20999999999#quot;"]
  n31(["altero só o nome e salvo"])
  n30 --> n31
  n32[/"nada é salvo"/]
  n31 --> n32
  n33[/"o campo do telefone mostra o motivo #quot;telephone-unknown-area-code#quot;"/]
  n32 --> n33
  n34{{"@CT-206 · Salvar sem corrigir um telefone gravado fora da regra"}}
  n33 --> n34
  n35["que preenchi o cadastro de um usuário"]
  n36(["o servidor recusa o telefone com o motivo #quot;telephone-unknown-area-code#quot;"])
  n35 --> n36
  n37[/"o campo do telefone mostra esse motivo até eu mudar o número"/]
  n36 --> n37
  n38[/"os outros dados continuam preenchidos"/]
  n37 --> n38
  n39{{"@CT-207 · Telefone recusado pelo servidor"}}
  n38 --> n39
  n40["um usuário sem telefone gravado"]
  n41(["abro o cadastro do usuário"])
  n40 --> n41
  n42[/"não vejo aviso de correção"/]
  n41 --> n42
  n43{{"@CT-208 · Usuário sem telefone gravado"}}
  n42 --> n43
```
