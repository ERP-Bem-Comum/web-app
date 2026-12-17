# language: pt
# Cenários da tela. A regra do servidor está em tests/contracts/core-api/draft-lifecycle.feature.
# O comportamento observado antes da implementação está em ../verificacao-hml.md.
Funcionalidade: Rascunho na tela Lançar Documento
  Como quem lança documentos
  Quero parar e continuar um lançamento
  Para concluir a nota sem digitar de novo nem criar documentos repetidos

  @CT-001
  Cenário: Reabrir mostra tudo o que foi salvo
    Dado um rascunho salvo com todos os campos preenchidos
    Quando reabro o rascunho
    Então todos os campos aparecem como foram salvos

  @CT-002
  Cenário: Salvar sem mudar nada não perde nada
    Dado um rascunho salvo com todos os campos preenchidos
    Quando reabro o rascunho e salvo sem mudar nada
    Então todos os campos continuam como foram salvos

  @CT-003
  Cenário: Salvar de novo atualiza o mesmo rascunho
    Dado um rascunho sem vencimento
    Quando reabro o rascunho, informo o vencimento e salvo
    Então a lista mostra um só rascunho da nota, com o vencimento

  @CT-004
  Cenário: Apagar um campo
    Dado um rascunho com descrição
    Quando reabro o rascunho, apago a descrição e salvo
    Então a lista mostra um só rascunho da nota, sem descrição

  @CT-005
  Cenário: Nota já lançada não impede salvar o rascunho
    Dado uma nota já lançada
    Quando salvo um rascunho da mesma nota
    Então o rascunho é salvo

  @CT-006
  Cenário: Conta-débito encerrada não impede salvar o rascunho
    Dado um rascunho com uma conta-débito que foi encerrada
    Quando reabro o rascunho e salvo
    Então o rascunho é salvo com a mesma conta-débito
    E a conta aparece como encerrada

  @CT-007
  Cenário: O contrato do fornecedor não troca a categorização salva
    Dado um rascunho com categorização diferente da do contrato do fornecedor
    Quando reabro o rascunho e salvo sem mudar nada
    Então a categorização continua como foi salva

  @CT-101
  Cenário: O arquivo de uma nota já lançada avisa, sem impedir
    Dado uma nota já lançada
    Quando envio o arquivo da mesma nota
    Então vejo que a nota já foi lançada e qual é o documento
    E posso salvar o rascunho

  @CT-102
  Cenário: O arquivo de uma nota que só tem rascunho não avisa
    Dado uma nota que só tem rascunho
    Quando envio o arquivo da mesma nota
    Então a leitura termina sem aviso de nota já lançada

  @CT-103
  Cenário: Sem como conferir a nota, a leitura não avisa
    Dado uma nota já lançada
    E que o servidor não consegue conferir a nota do arquivo
    Quando envio o arquivo da mesma nota
    Então a leitura termina sem aviso de nota já lançada

  @CT-104
  Cenário: Arquivo enviado em um rascunho reaberto
    Dado um rascunho salvo sem comprovante
    Quando reabro o rascunho e envio um arquivo
    Então os campos são preenchidos com a leitura
    E vejo que o arquivo não fica anexado ao rascunho

  @CT-201
  Cenário: Concluir com correções transforma o mesmo documento
    Dado um rascunho completo com valor de R$ 100,00
    Quando reabro o rascunho, mudo o valor para R$ 150,00 e salvo o documento
    Então o documento fica Aberto com valor de R$ 150,00
    E nenhum rascunho da nota sobra

  @CT-202
  Cenário: Nenhum campo se perde ao concluir
    Dado um rascunho salvo com todos os campos preenchidos
    Quando reabro o rascunho e salvo o documento
    Então o documento Aberto mantém todos os campos

  @CT-203
  Cenário: Concluir sem conta-débito
    Dado um rascunho completo sem conta-débito
    Quando reabro o rascunho e salvo o documento
    Então o documento fica Aberto

  @CT-301
  Cenário: O rascunho de um colega não impede o lançamento
    Dado um rascunho da nota salvo por um colega
    Quando lanço a mesma nota
    Então o documento fica Aberto

  @CT-302
  Cenário: Nota já lançada diz qual é o documento
    Dado um rascunho de uma nota que um colega já lançou
    Quando reabro o rascunho e salvo o documento
    Então vejo que a nota já foi lançada
    E posso abrir o documento existente

  @CT-303
  Cenário: Zeros à esquerda não diferenciam a nota
    Dado a nota "123", série "1", já lançada
    Quando lanço a nota "00123", série "001"
    Então o lançamento é recusado

  @CT-401
  Cenário: Cada recusa tem a sua mensagem
    Dado um rascunho que um colega alterou, concluiu ou excluiu depois que eu abri
    Quando salvo ou concluo o rascunho
    Então vejo qual dos três aconteceu
    E o que o colega fez é mantido
    E o que digitei continua na tela

  @CT-402
  Cenário: Documento incompleto não é enviado
    Dado um rascunho sem vencimento
    Quando reabro o rascunho
    Então não consigo salvar o documento
    E vejo que falta a data de vencimento

  @CT-403
  Cenário: Conta-débito recusada ao concluir
    Dado um rascunho com uma conta-débito que foi encerrada
    Quando reabro o rascunho e salvo o documento
    Então vejo que a conta-débito foi encerrada

  @CT-404
  Cenário: Excluir explica a recusa
    Dado um rascunho que um colega alterou, concluiu ou excluiu depois que eu abri a lista
    Quando excluo o rascunho
    Então vejo qual dos três aconteceu
    E o que o colega fez é mantido

  @CT-405
  Cenário: Dois cliques em Salvar Documento
    Dado um documento completo
    Quando clico duas vezes em "Salvar Documento"
    Então o documento é enviado uma só vez

  @CT-406
  Cenário: Documento lançado direto não é tratado como rascunho
    Dado um documento lançado direto
    Quando abro o documento
    Então a tela não oferece "Salvar rascunho"

  @CT-407
  Cenário: Rascunho que não existe mais
    Dado um rascunho que um colega excluiu
    Quando abro o endereço do rascunho
    Então vejo que o documento não existe mais
    E posso voltar à lista

  @CT-408
  Cenário: Carregar a versão atual depois da recusa
    Dado que não consegui salvar porque um colega alterou o rascunho
    Quando carrego a versão atual
    Então vejo o que o colega salvou
    E consigo salvar

  @CT-409
  Cenário: A versão aberta não muda sozinha
    Dado um rascunho que um colega alterou depois que eu abri
    Quando saio da aba, volto e salvo
    Então vejo que um colega alterou o rascunho
