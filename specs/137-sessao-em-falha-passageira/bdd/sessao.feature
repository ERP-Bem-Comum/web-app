# language: pt
Funcionalidade: Sessão durante uma falha passageira
  Como usuário do ERP
  Quero continuar conectado quando o servidor falha por um momento
  Para não perder o que estou fazendo nem entrar de novo sem motivo

  @CT-001
  Cenário: A renovação falha por um momento
    Dado que o meu acesso venceu e a sessão ainda vale
    E que o servidor está fora do ar ou recusa por excesso de requisições
    Quando faço uma ação
    Então vejo que o serviço está indisponível
    E continuo conectado

  @CT-002
  Cenário: O servidor recusa a sessão
    Dado que a minha sessão foi encerrada no servidor
    Quando faço uma ação
    Então vejo que a sessão expirou
    E preciso entrar de novo

  @CT-003
  Cenário: Abrir uma página durante a falha
    Dado que estou conectado
    E que o servidor está fora do ar ou recusa por excesso de requisições
    Quando abro uma página
    Então vejo que não foi possível abrir a página e posso tentar de novo
    E não sou mandado para o login

  @CT-004
  Cenário: Uma ação faz uma só requisição ao servidor
    Dado que estou conectado
    Quando faço uma ação
    Então a tela não consulta o meu usuário antes dela

  @CT-005
  Cenário: O token não chega ao navegador
    Quando o navegador chama qualquer função do servidor
    Então a resposta não traz o token de acesso
