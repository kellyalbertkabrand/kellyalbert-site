---
name: site-cinematografico-ka
description: Padrão de site cinematográfico da KA Inteligência para Marcas, em que a rolagem conduz um filme com um único protagonista que se transforma. USE SEMPRE que a Kelly pedir "site cinematográfico", "site que parece filme", "site com movimento", "site no estilo daqueles vídeos", "site igual ao do iceberg", ou quiser criar, propor ou ajustar um site ou uma página assim para a KA ou para um cliente.
---

# Site cinematográfico KA

Quando a Kelly pede "site cinematográfico", é ISTO que ela quer: **a rolagem é o filme**. A tela fica parada, um único objeto permanece em cena e se transforma conforme a pessoa desce, contando a história da marca. Descer avança, subir volta. Um site comum com efeitos de entrada (texto que aparece, bloco que desliza) NÃO atende.

Referências dela: dez sites gravados em vídeo. Guia visual com os trechos: https://claude.ai/artifact/U939rWdZvn9tT8yKGAEVay
Exemplo pronto da KA (iceberg de retícula): https://claude.ai/artifact/LMLdhRWXUsHfnUiFYzTBhc

## Regras do estilo
1. **Um protagonista só.** Objeto do mundo da marca. Se servir para o concorrente, trocar. O iceberg é da KA: nunca reutilizar em cliente.
2. **Transformação com sentido.** O movimento prova o que a empresa faz. Se tirar a animação e nada se perder, refazer a ideia.
3. **Cena presa na tela**, com movimento suavizado, de 4 a 6 telas de rolagem.
4. **Uma ideia por cena:** título de até 7 palavras e uma frase de apoio. Texto nunca sobre o objeto.
5. **Fundo sem emenda:** o fundo do vídeo ou da imagem tem a cor exata do site (exceto na viagem de câmera, em tela cheia).
6. **Seções costuradas:** algo cruza a divisa entre as seções. Sem corte seco.
7. **Uma cor por momento:** o fundo muda junto com o assunto.
8. **Letra como cenário:** palavra gigante atrás do objeto, para dar profundidade.
9. **Pouso:** depois do filme, página simples com serviços, prova e contato.

## Técnicas (escolher uma principal e no máximo duas de apoio)
| Técnica | Referência | Quando usar |
|---|---|---|
| Metamorfose: matéria-prima vira produto | Kebab | processo, antes e depois |
| Vista explodida: abre em camadas com legendas | Burger | revelar o valor que ninguém vê |
| Vitrine em arco: o item central acende e tinge o ambiente | Energético | linha de produtos, cases |
| Entrada em cena: ilustração chega e monta a página | Ovos | mascote, personalidade, orçamento menor |
| Fio condutor: líquido ou objeto atravessa as seções | Café, Sorvete | etapas com começo, meio e fim |
| Viagem de câmera em tela cheia | Caminhão | serviço, indústria, logística |
| Filme e loja alternados | Água | encantar e vender na mesma página |
| Objeto fixo, fundo muda e algo se soma | Batata | planos, etapas; o mais simples de produzir |
| Um mundo por item: cor, palavra gigante, elementos voando | Sushi | cardápio, coleção, portfólio |

## Como conduzir
1. Ler a base estratégica e o manual da marca. Faltando essência, posicionamento ou identidade, pedir.
2. Propor 3 protagonistas, recomendar um e mostrar o roteiro em 4 cenas (apresenta, mergulha, revela, transforma) com título e frase de cada uma. A Kelly valida textos antes de publicar.
3. Escolher a produção:
   - **Código** (formas, pontos, ilustração): serviço, método, grafismo próprio. Leve. Ponto de partida em `js/cinema.js`.
   - **Vídeo com Inteligência Artificial** (quadro inicial + quadro final, trechos de 4 a 6 s, câmera parada): produto físico, comida, espaços. Extrair quadros em WebP e desenhar em canvas conforme a rolagem. Se a ferramenta de vídeo não estiver disponível, entregar à Kelly os textos prontos para gerar as imagens e os vídeos.
   - **3D**: só quando a linha de embalagens justificar.
4. Montar, conferir em 360, 390, 768 e 1366 px em cada cena, e mostrar o link privado antes de trocar qualquer página principal.

## Textos prontos
**Quadros:** "Fotografia de produto de OBJETO, flutuando no centro, vista frontal levemente de cima. Fundo liso na cor CÓDIGO, sem textura e sem degradê. Luz suave da esquerda, sombra discreta. Espaço vazio à esquerda. Sem letras nem logotipo. 16:9. Estado: INICIAL ou FINAL, com a mesma luz, ângulo e fundo."
**Movimento:** "Transforme o quadro inicial no final em movimento contínuo e lento, sem cortes. Câmera parada. Fundo idêntico do início ao fim. O objeto MOVIMENTO. Sem texto, pessoas ou elementos novos. 5 segundos."
**Costura:** "Na primeira imagem o objeto sai pela borda de baixo em POSIÇÃO. Na segunda entra pela borda de cima na mesma posição, largura e direção."

## Obrigatório na entrega
- Título e contato visíveis na primeira tela; primeira tela leve (até 1 MB); sem som automático.
- Títulos em texto real; contraste conferido em todas as cenas.
- Enquadramento próprio para celular e versão parada para quem pede menos movimento no aparelho.
- Linhas de texto equilibradas; pontuação na cor do destaque; "Inteligência Artificial" por extenso; sem travessão.
- KA: seguir a skill sistema-visual-ka e o css/ka.css do site. Cliente: seguir o manual do cliente, nunca o visual da KA.
- Logo sempre lido do arquivo oficial, nunca redesenhado.
- Menu fixo sobre canvas: usar `opacity:.999` no menu, senão o navegador recorta a cena.

## Quando desaconselhar
Página de venda para anúncio, loja com muitos itens, site de consulta rápida. Dizer isso à Kelly e sugerir o formato filme e loja ou uma página simples.

## Modelo
`js/cinema.js` tem o motor (ROTEIRO com câmera por cena, vitrine, cortina de foto e costura de seções) e `home-cinema/index.html` é a página completa da KA que o usa. São ponto de partida técnico: geometria, cores e textos mudam a cada marca.
