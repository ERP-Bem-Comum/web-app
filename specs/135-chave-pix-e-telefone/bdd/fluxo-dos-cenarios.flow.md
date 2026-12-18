# Fluxograma gerado dos cenários

Gerado de `fluxo-dos-cenarios.feature` por `pnpm bdd:flow`. Não editar à mão.

```mermaid
flowchart TD
  n1["um arquivo com dois cenários que começam pelos mesmos passos"]
  n2(["gero o fluxograma"])
  n1 --> n2
  n3[/"os passos em comum aparecem uma única vez"/]
  n2 --> n3
  n4[/"o fluxo se divide no primeiro passo diferente"/]
  n3 --> n4
  n5{{"@CT-301 · Passos iguais no começo viram um tronco só"}}
  n4 --> n5
  n6["um arquivo de cenários"]
  n7(["gero o fluxograma duas vezes"])
  n6 --> n7
  n8[/"os dois resultados são idênticos"/]
  n7 --> n8
  n9{{"@CT-302 · A geração é determinística"}}
  n8 --> n9
  n10["um arquivo de cenários alterado depois da geração do fluxograma"]
  n11(["rodo os testes"])
  n10 --> n11
  n12[/"o teste aponta o fluxograma desatualizado"/]
  n11 --> n12
  n13{{"@CT-303 · Fluxograma desatualizado é apontado"}}
  n12 --> n13
  n14["um cenário identificado por #quot;@CT-001#quot; sem teste com esse identificador"]
  n15(["rodo os testes"])
  n14 --> n15
  n16[/"o teste aponta o cenário #quot;@CT-001#quot; sem cobertura"/]
  n15 --> n16
  n17{{"@CT-304 · Cenário sem teste é apontado"}}
  n16 --> n17
```
