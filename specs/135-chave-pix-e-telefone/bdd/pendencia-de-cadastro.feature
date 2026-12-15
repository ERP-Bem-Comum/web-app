# language: pt
Funcionalidade: Pendência em informação já cadastrada
  Como responsável pelo cadastro
  Quero ser levado às informações que precisam de correção
  Para resolver o problema antes que ele trave um pagamento

  @CT-101 @pendente
  Cenário: A grade mostra quem tem pendência
    Dado um parceiro com a chave Pix que o servidor não aceita mais
    Quando abro a lista de parceiros
    Então a linha do parceiro mostra "Corrigir chave Pix"

  @CT-102 @pendente
  Cenário: O cadastro explica a pendência e leva ao campo
    Dado um parceiro com a chave Pix que o servidor não aceita mais
    Quando abro o cadastro do parceiro
    Então vejo um aviso com o que está errado e como corrigir
    E a ação do aviso me leva ao campo da chave Pix

  @CT-103 @pendente
  Cenário: Pendência obrigatória impede salvar
    Dado um parceiro com a chave Pix que o servidor não aceita mais
    Quando altero outro dado e salvo sem corrigir a chave
    Então o cadastro não é salvo
    E o campo da chave Pix mostra o motivo

  @CT-104 @pendente
  Cenário: Pendência recomendada não impede salvar
    Dado um parceiro com a chave Pix de CPF com dígito inválido que o servidor aceita
    Quando altero outro dado e salvo sem corrigir a chave
    Então o cadastro é salvo
    E o aviso da chave Pix continua visível

  @CT-105 @pendente
  Cenário: A pendência some depois da correção
    Dado um parceiro com a chave Pix que o servidor não aceita mais
    Quando informo uma chave Pix válida e salvo
    Então o cadastro é salvo
    E o parceiro não mostra mais pendência

  @CT-106 @pendente
  Cenário: Quem só consulta vê o aviso sem a ação
    Dado um parceiro com a chave Pix que o servidor não aceita mais
    E que não tenho permissão para editar o parceiro
    Quando abro o cadastro do parceiro
    Então vejo um aviso com o que está errado
    E o aviso não oferece a ação de corrigir

  @CT-107 @pendente
  Cenário: A remessa distingue chave inválida de chave ausente
    Dado um título cujo favorecido tem a chave Pix em formato inválido
    Quando confiro o lote da remessa
    Então o título mostra "Chave Pix inválida no cadastro do favorecido"
