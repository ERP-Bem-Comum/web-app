# Pendência em informação já cadastrada

Gerado de `pendencia-de-cadastro.feature` por `pnpm bdd:flow`. Não editar à mão.

```mermaid
flowchart TD
  n1["um parceiro com a chave Pix que o servidor não aceita mais"]
  n2(["abro a lista de parceiros"])
  n1 --> n2
  n3[/"a linha do parceiro mostra #quot;Corrigir chave Pix#quot;"/]
  n2 --> n3
  n4{{"@CT-101 · A grade mostra quem tem pendência"}}
  n3 --> n4
  n5(["abro o cadastro do parceiro"])
  n1 --> n5
  n6[/"vejo um aviso com o que está errado e como corrigir"/]
  n5 --> n6
  n7[/"a ação do aviso me leva ao campo da chave Pix"/]
  n6 --> n7
  n8{{"@CT-102 · O cadastro explica a pendência e leva ao campo"}}
  n7 --> n8
  n9(["altero outro dado e salvo sem corrigir a chave"])
  n1 --> n9
  n10[/"o cadastro não é salvo"/]
  n9 --> n10
  n11[/"o campo da chave Pix mostra o motivo"/]
  n10 --> n11
  n12{{"@CT-103 · Pendência obrigatória impede salvar"}}
  n11 --> n12
  n13(["informo uma chave Pix válida e salvo"])
  n1 --> n13
  n14[/"o cadastro é salvo"/]
  n13 --> n14
  n15[/"o parceiro não mostra mais pendência"/]
  n14 --> n15
  n16{{"@CT-105 · A pendência some depois da correção"}}
  n15 --> n16
  n17["que não tenho permissão para editar o parceiro"]
  n1 --> n17
  n18(["abro o cadastro do parceiro"])
  n17 --> n18
  n19[/"vejo um aviso com o que está errado"/]
  n18 --> n19
  n20[/"o aviso não oferece a ação de corrigir"/]
  n19 --> n20
  n21{{"@CT-106 · Quem só consulta vê o aviso sem a ação"}}
  n20 --> n21
  n22["um parceiro com a chave Pix de CPF com dígito inválido que o servidor aceita"]
  n23(["altero outro dado e salvo sem corrigir a chave"])
  n22 --> n23
  n24[/"o cadastro é salvo"/]
  n23 --> n24
  n25[/"o aviso da chave Pix continua visível"/]
  n24 --> n25
  n26{{"@CT-104 · Pendência recomendada não impede salvar"}}
  n25 --> n26
  n27["um título cujo favorecido tem a chave Pix em formato inválido"]
  n28(["confiro o lote da remessa"])
  n27 --> n28
  n29[/"o título mostra #quot;Chave Pix inválida no cadastro do favorecido#quot;"/]
  n28 --> n29
  n30{{"@CT-107 · A remessa distingue chave inválida de chave ausente"}}
  n29 --> n30
```
