# Chave Pix do parceiro

Gerado de `chave-pix.feature` por `pnpm bdd:flow`. Não editar à mão.

```mermaid
flowchart TD
  n1["que estou preenchendo o cadastro de um parceiro"]
  n2(["informo a chave Pix de telefone #quot;(85) 99999-9999#quot;"])
  n1 --> n2
  n3(["salvo o cadastro"])
  n2 --> n3
  n4[/"a chave Pix registrada é #quot;+5585999999999#quot;"/]
  n3 --> n4
  n5{{"@CT-001 · Celular vira chave Pix no formato do banco"}}
  n4 --> n5
  n6(["informo a chave Pix de #lt;tipo#gt; #quot;#lt;chave#gt;#quot;"])
  n1 --> n6
  n7(["salvo o cadastro"])
  n6 --> n7
  n8[/"o cadastro não é salvo"/]
  n7 --> n8
  n9[/"o campo da chave Pix mostra o motivo #quot;#lt;motivo#gt;#quot;"/]
  n8 --> n9
  n10{{"@CT-002 · Chave que não corresponde ao tipo escolhido"}}
  n9 --> n10
  n11["que o telefone do parceiro é #quot;(85) 3222-1111#quot;"]
  n1 --> n11
  n12(["escolho a chave Pix do tipo telefone"])
  n11 --> n12
  n13[/"o campo da chave Pix fica vazio"/]
  n12 --> n13
  n14{{"@CT-003 · Telefone fixo do cadastro não é sugerido como chave"}}
  n13 --> n14
  n15(["o servidor recusa a chave Pix informada"])
  n1 --> n15
  n16[/"o campo da chave Pix mostra o motivo #quot;invalid-pix-key#quot;"/]
  n15 --> n16
  n17[/"os demais dados preenchidos continuam na tela"/]
  n16 --> n17
  n18{{"@CT-004 · O servidor recusa uma chave que a tela aceitou"}}
  n17 --> n18
  n19["que escolhi a chave Pix do tipo #lt;tipo#gt;"]
  n1 --> n19
  n20(["digito #quot;#lt;digitado#gt;#quot; no campo da chave"])
  n19 --> n20
  n21[/"o campo mostra #quot;#lt;mostrado#gt;#quot;"/]
  n20 --> n21
  n22{{"@CT-005 · Chave formatada conforme o tipo"}}
  n21 --> n22
  n23["um parceiro com a chave Pix de #lt;tipo#gt; #quot;#lt;gravada#gt;#quot;"]
  n1 --> n23
  n24(["abro o cadastro do parceiro"])
  n23 --> n24
  n25[/"o campo da chave Pix mostra #quot;#lt;gravada#gt;#quot;"/]
  n24 --> n25
  n26{{"@CT-006 · Chave gravada que não cabe na máscara"}}
  n25 --> n26
  n27["um parceiro com a chave Pix de telefone #quot;(85) 99999-9999#quot;"]
  n1 --> n27
  n28(["troco o tipo para chave aleatória"])
  n27 --> n28
  n29[/"o campo da chave Pix fica vazio"/]
  n28 --> n29
  n30{{"@CT-007 · Trocar o tipo não aproveita a chave do tipo anterior"}}
  n29 --> n30
```
