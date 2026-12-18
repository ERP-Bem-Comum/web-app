# language: pt
Funcionalidade: Chave Pix do parceiro
  Como responsável pelo cadastro de parceiros
  Quero saber na hora quando uma chave Pix não serve
  Para que o pagamento não volte do banco

  Contexto:
    Dado que estou preenchendo o cadastro de um parceiro

  @CT-001
  Cenário: Celular vira chave Pix no formato do banco
    Quando informo a chave Pix de telefone "(85) 99999-9999"
    E salvo o cadastro
    Então a chave Pix registrada é "+5585999999999"

  @CT-002
  Esquema do Cenário: Chave que não corresponde ao tipo escolhido
    Quando informo a chave Pix de <tipo> "<chave>"
    E salvo o cadastro
    Então o cadastro não é salvo
    E o campo da chave Pix mostra o motivo "<motivo>"

    Exemplos:
      | tipo      | chave              | motivo                      |
      | telefone  | (85) 3222-1111     | invalid-pix-key             |
      | telefone  | (20) 99999-9999    | telephone-unknown-area-code |
      | telefone  | (85) 69999-9999    | telephone-invalid-mobile    |
      | CPF       | 111.444.777-00     | invalid-cpf                 |
      | CNPJ      | 11.222.333/0001-00 | invalid-cnpj                |
      | e-mail    | financeiro@        | email-invalid-format        |
      | aleatória | 1234               | invalid-pix-key             |

  @CT-003
  Cenário: Telefone fixo do cadastro não é sugerido como chave
    Dado que o telefone do parceiro é "(85) 3222-1111"
    Quando escolho a chave Pix do tipo telefone
    Então o campo da chave Pix fica vazio

  @CT-004
  Cenário: O servidor recusa uma chave que a tela aceitou
    Quando o servidor recusa a chave Pix informada
    Então o campo da chave Pix mostra o motivo "invalid-pix-key"
    E os demais dados preenchidos continuam na tela

  @CT-005
  Esquema do Cenário: Chave formatada conforme o tipo
    Dado que escolhi a chave Pix do tipo <tipo>
    Quando digito "<digitado>" no campo da chave
    Então o campo mostra "<mostrado>"

    Exemplos:
      | tipo      | digitado            | mostrado            |
      | telefone  | 85999887766         | (85) 99988-7766     |
      | telefone  | +5585999887766      | (85) 99988-7766     |
      | telefone  | 85abc999887766      | (85) 99988-7766     |
      | CPF       | 11144477735         | 111.444.777-35      |
      | CNPJ      | 11222333000181      | 11.222.333/0001-81  |
      | e-mail    | financeiro@acme.dev | financeiro@acme.dev |
      | aleatória | 123e4567-e89b       | 123e4567-e89b       |

  @CT-006
  Esquema do Cenário: Chave gravada que não cabe na máscara
    Dado um parceiro com a chave Pix de <tipo> "<gravada>"
    Quando abro o cadastro do parceiro
    Então o campo da chave Pix mostra "<gravada>"

    Exemplos:
      | tipo     | gravada               |
      | telefone | maria@acme.dev        |
      | CPF      | 111444777350          |
      | CNPJ     | 11222333000181 filial |

  @CT-007
  Cenário: Trocar o tipo não aproveita a chave do tipo anterior
    Dado um parceiro com a chave Pix de telefone "(85) 99999-9999"
    Quando troco o tipo para chave aleatória
    Então o campo da chave Pix fica vazio
