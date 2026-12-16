# language: pt
Funcionalidade: Fluxograma gerado dos cenários
  Como pessoa que desenvolve a feature
  Quero ver os cenários como fluxograma
  Para discutir o comportamento antes do código

  @CT-301
  Cenário: Passos iguais no começo viram um tronco só
    Dado um arquivo com dois cenários que começam pelos mesmos passos
    Quando gero o fluxograma
    Então os passos em comum aparecem uma única vez
    E o fluxo se divide no primeiro passo diferente

  @CT-302
  Cenário: A geração é determinística
    Dado um arquivo de cenários
    Quando gero o fluxograma duas vezes
    Então os dois resultados são idênticos

  @CT-303
  Cenário: Fluxograma desatualizado é apontado
    Dado um arquivo de cenários alterado depois da geração do fluxograma
    Quando rodo os testes
    Então o teste aponta o fluxograma desatualizado

  @CT-304
  Cenário: Cenário sem teste é apontado
    Dado um cenário identificado por "@CT-001" sem teste com esse identificador
    Quando rodo os testes
    Então o teste aponta o cenário "@CT-001" sem cobertura
