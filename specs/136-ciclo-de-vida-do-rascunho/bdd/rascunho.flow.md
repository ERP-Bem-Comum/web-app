# Rascunho na tela Lançar Documento

Gerado de `rascunho.feature` por `pnpm bdd:flow`. Não editar à mão.

```mermaid
flowchart TD
  n1["um rascunho salvo com todos os campos preenchidos"]
  n2(["reabro o rascunho"])
  n1 --> n2
  n3[/"todos os campos aparecem como foram salvos"/]
  n2 --> n3
  n4{{"@CT-001 · Reabrir mostra tudo o que foi salvo"}}
  n3 --> n4
  n5(["reabro o rascunho e salvo sem mudar nada"])
  n1 --> n5
  n6[/"todos os campos continuam como foram salvos"/]
  n5 --> n6
  n7{{"@CT-002 · Salvar sem mudar nada não perde nada"}}
  n6 --> n7
  n8(["reabro o rascunho e salvo o documento"])
  n1 --> n8
  n9[/"o documento Aberto mantém todos os campos"/]
  n8 --> n9
  n10{{"@CT-202 · Nenhum campo se perde ao concluir"}}
  n9 --> n10
  n11["um rascunho sem vencimento"]
  n12(["reabro o rascunho, informo o vencimento e salvo"])
  n11 --> n12
  n13[/"a lista mostra um só rascunho da nota, com o vencimento"/]
  n12 --> n13
  n14{{"@CT-003 · Salvar de novo atualiza o mesmo rascunho"}}
  n13 --> n14
  n15(["reabro o rascunho"])
  n11 --> n15
  n16[/"não consigo salvar o documento"/]
  n15 --> n16
  n17[/"vejo que falta a data de vencimento"/]
  n16 --> n17
  n18{{"@CT-402 · Documento incompleto não é enviado"}}
  n17 --> n18
  n19["um rascunho com descrição"]
  n20(["reabro o rascunho, apago a descrição e salvo"])
  n19 --> n20
  n21[/"a lista mostra um só rascunho da nota, sem descrição"/]
  n20 --> n21
  n22{{"@CT-004 · Apagar um campo"}}
  n21 --> n22
  n23["uma nota já lançada"]
  n24(["salvo um rascunho da mesma nota"])
  n23 --> n24
  n25[/"o rascunho é salvo"/]
  n24 --> n25
  n26{{"@CT-005 · Nota já lançada não impede salvar o rascunho"}}
  n25 --> n26
  n27(["envio o arquivo da mesma nota"])
  n23 --> n27
  n28[/"vejo que a nota já foi lançada e qual é o documento"/]
  n27 --> n28
  n29[/"posso salvar o rascunho"/]
  n28 --> n29
  n30{{"@CT-101 · O arquivo de uma nota já lançada avisa, sem impedir"}}
  n29 --> n30
  n31["que o servidor não consegue conferir a nota do arquivo"]
  n23 --> n31
  n32(["envio o arquivo da mesma nota"])
  n31 --> n32
  n33[/"a leitura termina sem aviso de nota já lançada"/]
  n32 --> n33
  n34{{"@CT-103 · Sem como conferir a nota, a leitura não avisa"}}
  n33 --> n34
  n35["um rascunho com uma conta-débito que foi encerrada"]
  n36(["reabro o rascunho e salvo"])
  n35 --> n36
  n37[/"o rascunho é salvo com a mesma conta-débito"/]
  n36 --> n37
  n38[/"a conta aparece como encerrada"/]
  n37 --> n38
  n39{{"@CT-006 · Conta-débito encerrada não impede salvar o rascunho"}}
  n38 --> n39
  n40(["reabro o rascunho e salvo o documento"])
  n35 --> n40
  n41[/"vejo que a conta-débito foi encerrada"/]
  n40 --> n41
  n42{{"@CT-403 · Conta-débito recusada ao concluir"}}
  n41 --> n42
  n43["um rascunho com categorização diferente da do contrato do fornecedor"]
  n44(["reabro o rascunho e salvo sem mudar nada"])
  n43 --> n44
  n45[/"a categorização continua como foi salva"/]
  n44 --> n45
  n46{{"@CT-007 · O contrato do fornecedor não troca a categorização salva"}}
  n45 --> n46
  n47["uma nota que só tem rascunho"]
  n48(["envio o arquivo da mesma nota"])
  n47 --> n48
  n49[/"a leitura termina sem aviso de nota já lançada"/]
  n48 --> n49
  n50{{"@CT-102 · O arquivo de uma nota que só tem rascunho não avisa"}}
  n49 --> n50
  n51["um rascunho salvo sem comprovante"]
  n52(["reabro o rascunho e envio um arquivo"])
  n51 --> n52
  n53[/"os campos são preenchidos com a leitura"/]
  n52 --> n53
  n54[/"vejo que o arquivo não fica anexado ao rascunho"/]
  n53 --> n54
  n55{{"@CT-104 · Arquivo enviado em um rascunho reaberto"}}
  n54 --> n55
  n56["um rascunho completo com valor de R$ 100,00"]
  n57(["reabro o rascunho, mudo o valor para R$ 150,00 e salvo o documento"])
  n56 --> n57
  n58[/"o documento fica Aberto com valor de R$ 150,00"/]
  n57 --> n58
  n59[/"nenhum rascunho da nota sobra"/]
  n58 --> n59
  n60{{"@CT-201 · Concluir com correções transforma o mesmo documento"}}
  n59 --> n60
  n61["um rascunho completo sem conta-débito"]
  n62(["reabro o rascunho e salvo o documento"])
  n61 --> n62
  n63[/"o documento fica Aberto"/]
  n62 --> n63
  n64{{"@CT-203 · Concluir sem conta-débito"}}
  n63 --> n64
  n65["um rascunho da nota salvo por um colega"]
  n66(["lanço a mesma nota"])
  n65 --> n66
  n67[/"o documento fica Aberto"/]
  n66 --> n67
  n68{{"@CT-301 · O rascunho de um colega não impede o lançamento"}}
  n67 --> n68
  n69["um rascunho de uma nota que um colega já lançou"]
  n70(["reabro o rascunho e salvo o documento"])
  n69 --> n70
  n71[/"vejo que a nota já foi lançada"/]
  n70 --> n71
  n72[/"posso abrir o documento existente"/]
  n71 --> n72
  n73{{"@CT-302 · Nota já lançada diz qual é o documento"}}
  n72 --> n73
  n74["a nota #quot;123#quot;, série #quot;1#quot;, já lançada"]
  n75(["lanço a nota #quot;00123#quot;, série #quot;001#quot;"])
  n74 --> n75
  n76[/"o lançamento é recusado"/]
  n75 --> n76
  n77{{"@CT-303 · Zeros à esquerda não diferenciam a nota"}}
  n76 --> n77
  n78["um rascunho que um colega alterou, concluiu ou excluiu depois que eu abri"]
  n79(["salvo ou concluo o rascunho"])
  n78 --> n79
  n80[/"vejo qual dos três aconteceu"/]
  n79 --> n80
  n81[/"o que o colega fez é mantido"/]
  n80 --> n81
  n82[/"o que digitei continua na tela"/]
  n81 --> n82
  n83{{"@CT-401 · Cada recusa tem a sua mensagem"}}
  n82 --> n83
  n84["um rascunho que um colega alterou, concluiu ou excluiu depois que eu abri a lista"]
  n85(["excluo o rascunho"])
  n84 --> n85
  n86[/"vejo qual dos três aconteceu"/]
  n85 --> n86
  n87[/"o que o colega fez é mantido"/]
  n86 --> n87
  n88{{"@CT-404 · Excluir explica a recusa"}}
  n87 --> n88
  n89["um documento completo"]
  n90(["clico duas vezes em #quot;Salvar Documento#quot;"])
  n89 --> n90
  n91[/"o documento é enviado uma só vez"/]
  n90 --> n91
  n92{{"@CT-405 · Dois cliques em Salvar Documento"}}
  n91 --> n92
  n93["um documento lançado direto"]
  n94(["abro o documento"])
  n93 --> n94
  n95[/"a tela não oferece #quot;Salvar rascunho#quot;"/]
  n94 --> n95
  n96{{"@CT-406 · Documento lançado direto não é tratado como rascunho"}}
  n95 --> n96
  n97["um rascunho que um colega excluiu"]
  n98(["abro o endereço do rascunho"])
  n97 --> n98
  n99[/"vejo que o documento não existe mais"/]
  n98 --> n99
  n100[/"posso voltar à lista"/]
  n99 --> n100
  n101{{"@CT-407 · Rascunho que não existe mais"}}
  n100 --> n101
  n102["que não consegui salvar porque um colega alterou o rascunho"]
  n103(["carrego a versão atual"])
  n102 --> n103
  n104[/"vejo o que o colega salvou"/]
  n103 --> n104
  n105[/"consigo salvar"/]
  n104 --> n105
  n106{{"@CT-408 · Carregar a versão atual depois da recusa"}}
  n105 --> n106
  n107["um rascunho que um colega alterou depois que eu abri"]
  n108(["saio da aba, volto e salvo"])
  n107 --> n108
  n109[/"vejo que um colega alterou o rascunho"/]
  n108 --> n109
  n110{{"@CT-409 · A versão aberta não muda sozinha"}}
  n109 --> n110
```
