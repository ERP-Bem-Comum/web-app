# language: pt
Funcionalidade: Telefone do usuário
  Como pessoa que cadastra ou edita um usuário
  Quero saber por que um telefone foi recusado
  Para corrigi-lo sem adivinhar

  @CT-201 @pendente
  Esquema do Cenário: Telefone aceito
    Dado que estou editando o telefone de um usuário
    Quando informo o telefone "<telefone>" e salvo
    Então o telefone registrado é "<registrado>"

    Exemplos:
      | telefone            | registrado  |
      | (85) 99999-9999     | 85999999999 |
      | (85) 3222-1111      | 8532221111  |
      | +55 (85) 99999-9999 | 85999999999 |

  @CT-202 @pendente
  Esquema do Cenário: Telefone recusado com o motivo
    Dado que estou editando o telefone de um usuário
    Quando informo o telefone "<telefone>" e salvo
    Então o telefone não é salvo
    E o campo do telefone mostra o motivo "<motivo>"

    Exemplos:
      | telefone          | motivo                             |
      | 85 99999-9999 r.2 | telephone-invalid-character        |
      | ()                | telephone-empty                    |
      | +1 415 555 0100   | telephone-unsupported-country-code |
      | 85 9999           | telephone-invalid-length           |
      | (20) 99999-9999   | telephone-unknown-area-code        |
      | (85) 69999-9999   | telephone-invalid-mobile           |
      | (85) 8222-1111    | telephone-invalid-landline         |

  @CT-203 @pendente
  Cenário: Telefone antigo fora da regra atual
    Dado um usuário cujo telefone gravado não é mais aceito
    Quando abro o cadastro do usuário
    Então vejo um aviso com o que está errado e como corrigir
