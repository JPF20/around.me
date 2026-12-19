# App de Lisboa: edifícios, parques, jardins e árvores. Design v1

19-12-2026 · João Figueiredo

## Intenção
Uma página web partilhável, pensada para o telemóvel. Mostra, para o que está à tua frente em Lisboa, uma ficha simples com informação pública que hoje está espalhada. A inspiração é o projeto de NYC do wacomo. A diferença é o olhar de arquiteto paisagista: os jardins, os parques e as árvores têm o mesmo peso que os edifícios. Deve poder servir de peça de portfólio e evoluir mais tarde para uma app nativa.

## Objetivos (v1)
- **A localização é essencial** (decisão do João, 19-12): a app usa o GPS e a bússola do telemóvel para mostrar o que está **à tua frente**, ou seja, o elemento mais próximo na direção para onde estás virado. Se não houver bússola, mostra o mais próximo. Também se pode tocar em qualquer ponto do mapa.
- Três tipos de ficha: **Edifício**, **Jardim/Parque** e **Árvore notável**.
- Filtros por tipo, época e autor.
- Inglês como língua principal e português como segunda língua (alternar EN/PT).
- Cada facto tem a fonte ligada.
- Zona piloto: Estrela, Lapa e Príncipe Real (decisão minha; pode mudar).

## Fora do âmbito (v1)
App nativa, contas de utilizador, contributos do público, a cidade inteira, dados em tempo real.

## Falhas a evitar
- Apresentar como certo um facto não verificado. O que não estiver confirmado leva a marca "unverified" ou fica de fora.
- Uma interface cheia de menus. Deve parecer um objeto e não um site.
- Copiar o aspeto do wacomo. A linguagem é a mesma, mas a identidade é própria.

## Aspeto
Segue o design do wacomo (decisão do João, 19-12), adaptado a uma versão mais completa com edifícios, parques, jardins e árvores. Uma ficha como as etiquetas de um museu: fundo quase branco, texto pequeno e preto, etiquetas discretas nos cantos (tipo · ano), muito espaço vazio e um ícone mínimo. Os jardins têm um acento verde. As árvores têm um desenho de linha da espécie. O mapa é claro e neutro, e as fichas sobem de baixo, como uma folha.

## Fontes de dados (abertas)
- **Arvoredo de Lisboa:** CML, GeoJSON, CC0.
- **Principais parques e jardins:** a camada de áreas verdes da CML.
- **Prémios Valmor / Municipal de Arquitetura:** um bom ponto de partida para os edifícios, com o ano e o autor.
- **Imóveis de interesse municipal e património classificado:** CML e DGPC/SIPA.
- **OpenStreetMap:** as formas e os nomes dos edifícios.
- **Camada curada:** os autores dos jardins, os anos e a ideia de projeto. Eu escrevo um rascunho com fontes e tu revês.

## Decisões minhas (podes mudar)
- O arvoredo da CML tem milhares de árvores de rua. Na v1 só aparecem árvores notáveis ou classificadas. Cada jardim mostra as suas espécies principais.
- Os dados ficam preparados num ficheiro e não são pedidos em tempo real. Assim a página é rápida e não falha.
- A página é publicada com um link privado teu, e és tu que decides quando a partilhas.
- Os mesmos dados servem depois para a app nativa.

## Riscos a confirmar na construção
- Se a localização e a bússola funcionam dentro da página publicada. Como são essenciais, se não funcionarem a página é alojada noutro sítio (por exemplo, GitHub Pages).
- Que campos traz cada conjunto de dados (autor, ano, espécie).

## Passos
1. Maqueta da ficha e do mapa para reagires.
2. Recolha e verificação dos dados da zona piloto.
3. Construção da página e testes no telemóvel.
4. A tua revisão dos textos dos jardins.

## Em aberto
O nome da app.
