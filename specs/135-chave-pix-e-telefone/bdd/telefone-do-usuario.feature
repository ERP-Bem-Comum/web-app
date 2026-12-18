# language: pt
Funcionalidade: Telefone do usuário
  Como pessoa que cadastra ou edita um usuário
  Quero saber por que um telefone foi recusado
  Para corrigi-lo sem adivinhar

  @CT-201
  Esquema do Cenário: Telefone aceito
    Dado que estou editando o telefone de um usuário
    Quando informo o telefone "<telefone>" e salvo
    Então o telefone registrado é "<registrado>"

    Exemplos:
      | telefone            | registrado  |
      | (85) 99999-9999     | 85999999999 |
      | (85) 3222-1111      | 8532221111  |
      | +55 (85) 99999-9999 | 85999999999 |

  @CT-202
  Esquema do Cenário: Telefone recusado com o motivo
    Dado que estou editando o telefone de um usuário
    Quando informo o telefone "<telefone>" e salvo
    Então o telefone não é salvo
    E o campo do telefone mostra o motivo "<motivo>"

    Exemplos:
      | telefone          | motivo                             |
      | ()                | telephone-empty                    |
      | +1 415 555 0100   | telephone-unsupported-country-code |
      | 85 9999           | telephone-invalid-length           |
      | (20) 99999-9999   | telephone-unknown-area-code        |
      | (85) 69999-9999   | telephone-invalid-mobile           |
      | (85) 8222-1111    | telephone-invalid-landline         |

  @CT-203
  Cenário: Telefone antigo fora da regra atual
    Dado um usuário cujo telefone gravado não é mais aceito
    Quando abro o cadastro do usuário
    Então vejo um aviso com o que está errado e como corrigir

  @CT-204
  Esquema do Cenário: Código do país no campo de telefone
    Dado um campo de telefone vazio
    Quando colo "<colado>"
    Então o campo mostra "<mostrado>"
    E o valor informado é "<valor>"

    Exemplos:
      | colado              | mostrado        | valor        |
      | +55 (85) 99999-9999 | (85) 99999-9999 | 85999999999  |
      | 5585999999999       | (85) 99999-9999 | 85999999999  |
      | 558532221111        | (85) 3222-1111  | 8532221111   |
      | (55) 99999-9999     | (55) 99999-9999 | 55999999999  |
      | +55 55 99999-9999   | (55) 99999-9999 | 55999999999  |
      | +1 415 555 0100     | +14155550100    | +14155550100 |

  @CT-205
  Cenário: Dígito a mais em telefone do DDD 55
    Dado um campo com o telefone "(55) 99612-3456"
    Quando digito "7" e salvo
    Então o campo mostra "(55) 99612-34567"
    E o campo do telefone mostra o motivo "telephone-invalid-length"

  @CT-206
  Cenário: Salvar sem corrigir um telefone gravado fora da regra
    Dado um usuário cujo telefone gravado é "20999999999"
    Quando altero só o nome e salvo
    Então nada é salvo
    E o campo do telefone mostra o motivo "telephone-unknown-area-code"

  @CT-207
  Cenário: Telefone recusado pelo servidor
    Dado que preenchi o cadastro de um usuário
    Quando o servidor recusa o telefone com o motivo "telephone-unknown-area-code"
    Então o campo do telefone mostra esse motivo até eu mudar o número
    E os outros dados continuam preenchidos

  @CT-208
  Cenário: Usuário sem telefone gravado
    Dado um usuário sem telefone gravado
    Quando abro o cadastro do usuário
    Então não vejo aviso de correção

  @CT-209
  Esquema do Cenário: Código do país digitado sem o +
    Dado um campo de telefone vazio
    Quando digito "<digitado>" número por número
    Então o campo mostra "<mostrado>"
    E o valor informado é "<valor>"

    Exemplos:
      | digitado      | mostrado        | valor       |
      | 5585999887766 | (85) 99988-7766 | 85999887766 |
      | 558532221111  | (85) 3222-1111  | 8532221111  |
      | 5555996123456 | (55) 99612-3456 | 55996123456 |

  @CT-210
  Cenário: Número com o código do país ainda incompleto
    Dado um campo de telefone vazio
    Quando digito "558599988776" número por número e salvo
    Então o campo mostra "(55) 85999-88776"
    E o campo do telefone mostra o motivo "telephone-invalid-length"
