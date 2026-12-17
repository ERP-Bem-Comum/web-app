# 135 — Chave Pix, telefone e pendências de cadastro (front)

**Tamanho:** M · **Status:** em andamento (fatias 0 a 6 feitas) · **Data:** 2026-12-15
**Backend:** core-api ADR-0081 (#1148) e ADR-0082 (#1149), na `dev` em `342e01fc`. Nada muda no core.

## Problema

- O core passou a recusar chave Pix de telefone que não seja celular (`invalid-pix-key`) e trocou `telephone-invalid`
  por um código para cada motivo. O front mostra só "Há campos inválidos" ou "Dados inválidos".
- Há dado gravado fora da regra nova. O core o sinaliza em `pixKey.needsCorrection`, que o front descarta.
- Fornecedor, financiador e ACT reenviam a chave gravada na edição: se ela for inválida, nenhuma edição é salva.
- No pré-voo da remessa, chave malformada aparece como "Sem chave PIX no cadastro do favorecido".

## Decisões (Gabriel, 15/12)

1. O front pode recusar mais que o core, usando os códigos de erro do core como vocabulário.
2. Informação já cadastrada que precisa de correção é indicada ao usuário.
3. Gherkin sem dependência nova; um gerador simples e determinístico produz os fluxogramas.
4. "Somente TSDoc" vale para os arquivos novos e para os existentes que a spec toca. O lint cobre os
   caminhos de `TSDOC_FILES`, em `eslint.config.js`, com duas regras: `tsdoc-only` recusa comentário que não é TSDoc, e
   `tsdoc-contract` recusa TSDoc usado como prosa. Cada uma tem em `scripts/eslint/` a sua lista de arquivos a limpar.
5. Pendência de cadastro em dois níveis: obrigatória e recomendada.
6. Telefone de financiador e de colaborador fica fora: o core ainda não o valida (passo 4 do ADR-0081).

## Regra

| Tipo      | Regra do core                    | Regra a mais do front | Código do motivo                       |
| --------- | -------------------------------- | --------------------- | -------------------------------------- |
| telefone  | celular válido, gravado em E.164 | —                     | `telephone-*`; fixo: `invalid-pix-key` |
| CPF       | até 99 caracteres ASCII          | dígito verificador    | `invalid-cpf`                          |
| CNPJ      | até 99 caracteres ASCII          | dígito verificador    | `invalid-cnpj`                         |
| e-mail    | até 99 caracteres ASCII          | formato               | `email-invalid-format`                 |
| aleatória | até 99 caracteres ASCII          | UUID                  | `invalid-pix-key`                      |

## Contrato do telefone

`tests/contracts/core-api/telephone.feature` é cópia sem alteração de `tests/bdd/shared/kernel/telephone.feature` do
core-api. `tests/shared/contact/telephone.test.ts` roda as tabelas dela contra o VO do front e falha se surgir um
cenário que o front não verifica nem declara como exclusivo do core. Origem da cópia: `342e01fc`.

Para atualizar, com os dois repositórios lado a lado, e depois rodar `pnpm test`:

```bash
git -C ../core-api show origin/dev:tests/bdd/shared/kernel/telephone.feature > tests/contracts/core-api/telephone.feature
```

O core não executa o próprio `.feature`: os testes dele repetem os casos. O contrato só vale se o arquivo acompanhar o
código de lá.

## Máscara do telefone

A máscara é compartilhada: vale também para contratos, financiadores, colaboradores e autocadastro.

- O 55 do país sai do campo quando vem com `+` ou quando o resto tem tamanho de telefone.
- Ao digitar sem o `+`, os dois primeiros dígitos aparecem como DDD `(55)`. O 55 sai quando o resto vira um telefone
  completo: `5585999887766` termina em `(85) 99988-7766`. Até lá, os dígitos a mais ficam visíveis e são recusados com
  `telephone-invalid-length`.
- `55 9X` seguido de um fixo tem duas leituras: código do país, ou celular do DDD 55 com dígito a mais. O campo não
  escolhe: mantém `(55) 99612-34567` e a validação recusa. Para o fixo, a pessoa digita o `+` ou omite o 55.
- Por isso o VO lê `(55)` entre parênteses como DDD. Nesse ponto o front recusa mais que o core.
- Número de outro país conserva o `+`, para que a regra o recuse com o motivo certo. Onde a regra ainda não existe
  (contratos, financiadores e colaboradores), ele é guardado com o `+`, e não mais como se fosse brasileiro.
- Letras e símbolos são apagados, então `telephone-invalid-character` não aparece ao digitar.
- O campo guarda o que mostra: dígito além do 11º é descartado ao digitar, salvo em número que começa com 55. Em
  telefone já gravado, ele aparece.
- Contratos, financiadores e colaboradores ainda não validam o telefone: neles o dígito a mais aparece, sem mensagem, e
  pode ser gravado.

## Máscara da chave Pix

- Telefone, CPF e CNPJ têm máscara. E-mail e chave aleatória ficam como foram digitados.
- Chave gravada que a máscara esconderia em parte aparece como foi gravada, para a pessoa ver o que corrigir.
- Trocar o tipo descarta a chave anterior. O cadastro, e o detalhe do colaborador, preenchem com o dado do parceiro
  quando há; os outros detalhes deixam o campo vazio. Salvar com o campo vazio grava o parceiro sem chave.

## Pendência de cadastro

| Nível       | Quando                            | Efeito                                       |
| ----------- | --------------------------------- | -------------------------------------------- |
| Obrigatória | o core recusaria o dado gravado   | avisa e impede salvar até corrigir           |
| Recomendada | só a regra a mais do front recusa | avisa; salvar sem mexer no campo é permitido |

A regra a mais vale para chave nova ou alterada. O BFF aplica só a regra do core, porque não sabe se a chave mudou.

Onde aparece: selo na grade de parceiros (só a obrigatória), aviso no cadastro com ação que leva ao campo, e texto correto no pré-voo.
O core devolve `needsCorrection` na lista e no detalhe, mas não filtra por ele: um filtro "com pendência" depende de
mudança no core e fica fora.

## Desenho

| Peça                                            | Pattern                                      | Responsabilidade                                |
| ----------------------------------------------- | -------------------------------------------- | ----------------------------------------------- |
| `src/shared/contact/telephone.ts`               | Value Object, Specification                  | validar, classificar e formatar telefone        |
| `src/shared/payment/pix-key.ts`                 | Value Object, Strategy por tabela de funções | validar a chave conforme o tipo                 |
| `src/shared/contact/telephone-input.ts`         | funções puras, usadas pelo átomo `Input`     | pôr e tirar a máscara do telefone               |
| `src/shared/payment/pix-key-input.ts`           | Strategy por tabela de funções               | pôr e tirar a máscara da chave conforme o tipo  |
| `partners/client/shared/pix-key-input`          | componente de apresentação                   | campo da chave Pix das oito telas de parceiro   |
| `partners/client/domain/registration-issues.ts` | Specification                                | dizer quais pendências um cadastro tem          |
| adapters `core-api`                             | Anticorruption Layer                         | traduzir `needsCorrection` e os códigos de erro |
| `scripts/bdd/`                                  | Interpreter mínimo, árvore de prefixos       | `.feature` em fluxograma Mermaid                |

Saem os VOs `PixKey` e `Phone` de `partners/server/domain`, usados só por testes.

## Fatias

0. **Feita.** Gerador de fluxogramas (`pnpm bdd:flow`) e teste que liga cada `@CT` a um teste cujo título começa
   com `[135 @CT-nnn]`. Cenário ainda sem implementação leva `@pendente`, que sai quando o teste entra.
1. **Feita.** VO de telefone, verificado pelo contrato do core.
2. **Feita.** VO de chave Pix, no lugar dos seis schemas. A tela mostra o motivo da recusa, a chave nova de CPF e de
   CNPJ é gravada sem pontuação (o core a envia ao banco como foi gravada) e telefone fixo não é mais sugerido.
3. **Feita.** Tradução de `invalid-pix-key` e, no detalhe, de `needsCorrection`. A recusa do servidor marca o campo
   enquanto ele tiver a chave recusada. Os cadastros de parceiros não devolvem `telephone-*`: esses códigos são da
   fatia 5. `needsCorrection` da lista entra na fatia 4, com o selo da grade.
4. **Feita.** Pendências: domínio, grade, cadastro e pré-voo. O selo da grade mostra só a obrigatória, que vem do core.
   O acordo sem repasse não tem pendência de chave, porque não a usa.
5. **Feita.** Telefone do usuário. Cadastro, detalhe e "Minha Conta" validam com o VO e mostram o motivo no campo, venha
   ele da tela ou do core. Telefone gravado fora da regra gera aviso no detalhe e em "Minha Conta"; sem telefone gravado,
   não há aviso. O core só devolve telefone antigo que cumpria a regra anterior dele: DDD inexistente a partir de 20 ou
   fixo começando com 0, 1, 7, 8 ou 9. O que não cumpria nem essa (letras, tamanho errado) ele devolve vazio, sem
   sinalizar, e o campo aparece em branco, sem aviso.
6. **Feita.** Máscara da chave Pix nas oito telas de parceiro e código do país digitado sem o `+`. Achado no teste em
   homologação de 16/12: `5585999887766` digitado virava `(55) 85999-8877`, um telefone válido e errado.

Cada fatia segue vermelho, verde e refatoração, com `pnpm verify` verde no fim.

## Fora do escopo

- Duplicidade de documento fiscal (spec própria, a seguir).
- Filtro da grade por pendência.
- Limpeza dos comentários do catálogo de textos e dos arquivos que a spec não toca.
