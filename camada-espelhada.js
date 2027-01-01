// Camada "Novas Terras — ampliação externa" para o Atlas Polar
// Corrigido em 2027-01-01 conforme o Diogo: o Atlas já está formado e
// NÃO se mexe no que já existe (trópicos de Câncer/Capricórnio e roda
// dos signos já estão lá dentro). A tarefa é AMPLIAR por fora.
//
// O que entendi (explicado antes de gerar, como ele pediu):
// - Círculo vermelho interno do print = ATLAS, o que já existe (R=372).
// - Círculo amarelo externo = NOVAS TERRAS, o mapa que ainda não temos,
//   sem referência — só o espaço de ampliação em volta do Atlas.
// - Mesma proporção, φ cravado, círculo dentro de círculo: agora o
//   Atlas é o círculo interno e as Novas Terras o externo expandido,
//   raio = R·φ = 372·1,618 = 602.
// - Referência: a roda dos signos dentro do Trópico de Capricórnio
//   (r=234,4); 234,4·φ = 379,3 ≈ borda do Atlas (372, ~2%). Ou seja,
//   a mesma proporção se repete: Capricórnio -> Atlas -> Novas Terras.
// - O Atlas fica CENTRADO sempre na tela, como já é. Ao clicar no
//   botãozinho, abre um espaço a mais em volta (enquadramento maior,
//   centrado no Atlas) e é nesse espaço extra que entram as
//   proporções/novas terras, acrescentando terras naquele circulozinho
//   externo. A proporção áurea sai certinha na referência grifada de
//   vermelho, a bolinha que parece a cratera da Lua — âncora final.
// - Botãozinho de ampliar/não ampliar na parte terrestre do Atlas,
//   embaixo, junto das camadas ("Camadas do Atlas"), sincronizado com
//   o checkbox da camada. Começa desligado: o Atlas abre como está.
//   Ao ligar, só o enquadramento abre (viewBox) para caber o círculo
//   maior; ao desligar, volta ao original. Nada do Atlas é
//   redesenhado ou alterado: camada de solo, localidades e
//   latitude/longitude existentes ficam preservadas e funcionando —
//   esta camada não toca na projeção nem nas coordenadas.
// - PROIBIDO copiar o design do mapa de referência: ele é só
//   referência de proporção/dimensão. A proporção é feita direto das
//   medidas do Atlas (lat/lon e escala dele: R=372 para 180° de
//   latitude = 2,067 px/grau). Só nas terras que não temos no Atlas
//   entra o que se enxerga da referência (formas/dimensões), desenhado
//   no estilo visual do próprio Atlas (cores --land/--accent/--green,
//   rótulos mono), sem copiar o design do mapa de referência.
// - Rotação TRAVADA para os continentes coincidirem do mesmo lado
//   (Austrália com Austrália, África com África — nada de um em cima
//   e o outro embaixo). Não basta escalar em φ: a orientação angular
//   fecha junto, girando +18,94° (direção do Mar Morto, 9,50°, até a
//   direção da bolinha/cratera, 28,44°), sem espelhar longitude.
// - Ponto de início da proporção áurea confirmado pelo Diogo: o Mar
//   Morto, âncora em Israel (lat 31,5, lon 35,5 — não há localidade
//   nomeada no Atlas, então entra pelas coordenadas na projeção dele).
//   A proporção parte dali, aplica φ no raio a partir do centro e sai
//   certinha na bolinha/cratera grifada de vermelho (borda do Atlas).
// - ADENDO (2027-01-01): medida Mar Morto -> bolinha vermelha marcada
//   com caneta no Paint desenhada e rotulada com as medidas reais
//   (260,6 px = 0,70·R; círculo de raio igual a essa distância,
//   centrado no Mar Morto, passa pela bolinha). HONESTO: essa
//   distância NÃO é φ·R (601,9) nem fecha o φ radial do Mar Morto
//   (ponto φ cai 176,4 px antes da bolinha, ângulo fechado pelo
//   giro). Os círculos do Atlas/Novas Terras seguem R e R·φ,
//   concêntricos desde a v6; a medida é referência, sem ajuste escondido.
// - Blocos liga/desliga (padrão das camadas do Atlas) para: medida
//   Mar Morto->bolinha, territórios novos e marcas φ.
// - ADENDO 2 (2027-01-01): a opção de ativar/desativar a linha de
//   medida também fica na lista principal "Camadas do Atlas", logo
//   embaixo de "Trópicos", no mesmo padrão dos toggles vizinhos
//   (Trópicos, Céu Estelar, Visual/radial verde), sincronizada nos
//   dois sentidos com o bloco do painel Novas Terras φ.
// - ADENDO 3 (2027-01-01): o Yank não quer textos internos escritos
//   no mapa ("bolinha", valores, provisório) — são informação
//   interna, ficam só nas notas e em window.AtlasNovasTerrasMedida.
//   E a linha não é reta nem sai pela África: vira ESPIRAL ÁUREA
//   logarítmica tipo concha de caracol (raio ×φ a cada quarto de
//   volta), saindo do Mar Morto, girando pelo norte/oeste (lado
//   cheio das Américas; Austrália no lado aberto) e fechando na
//   bolinha na borda do Atlas.
// - Os novos territórios entram como camada EDITÁVEL por cima, só na
//   faixa externa: arrastar para mover, duplo clique para renomear,
//   posições salvas no navegador e exportáveis em JSON, para mexerem
//   depois e virarem parte do mapa.
// - A árvore central (eixo/polo no centro do Atlas) é referência:
//   não apagar nem cobrir. A faixa externa exclui o interior do Atlas
//   e o anel de referência ao redor do centro tem preenchimento
//   transparente.
//
// CORREÇÃO v6 (2027-01-01, teste no site da v5): o círculo externo
// era excêntrico (centro deslocado para cima/esquerda, tangência
// inferior-direita), então ao ampliar o conjunto caía no canto
// superior esquerdo e o Atlas ficava no quadrante inferior direito
// do círculo grande. Instrução permanente do Yank: Atlas SEMPRE
// centrado, com o espaço extra ao redor. Agora os círculos são
// CONCÊNTRICOS: Novas Terras com o mesmo centro do Atlas (400,400)
// e raio R·φ; o enquadramento ampliado é centrado nesse mesmo ponto.
// A bolinha continua sendo o ponto na borda do Atlas (direção
// ~28,4° baixo-direita) onde a espiral áurea fecha — só não é mais
// ponto de tangência entre os dois círculos.
//
// ADENDO 5 (2027-01-01): Yank pediu a espiral ESPELHADA (quiralidade
// invertida em relação à v7 do 4º anel por SC), começando no Mar
// Morto, na medida áurea correta, sem precisar passar por cima de
// Santa Catarina. Conferido antes: Mar Morto (r=120,9, direção
// 9,5°) e SC (r=242,8, direção 95,5°) não fecham juntos — razão de
// raios 2,008 exige varredura de 130,4°, mas a diferença angular é
// 86°/274°; na direção de SC a espiral espelhada está em r=191,5,
// curta. Implementação: logarítmica centrada no Atlas, início exato
// no Mar Morto, sentido crescente (espelhado), ×φ a cada quarto de
// volta, corte exato na barreira do círculo grande (R·φ).
// Distância mínima a SC ~49,6 px (sem forçar), registrada em
// window.AtlasNovasTerrasMedida.
//
// ADENDO 6 (2027-01-01, v9): Yank pediu as outras terras com
// característica de continente, na mesma proporção das referências.
// Os blocos provisórios viram costas irregulares naturais
// (penínsulas, baías, cabos, ilhotas costeiras) no estilo do Atlas,
// mantendo posição/tamanho geral/alongamento de cada território
// (arco O/NO/N, lado da Austrália mais aberto). Desenho genérico
// gerado por harmônicas — NÃO copia o design do mapa de referência,
// que segue só como proporção/quais terras existem. Editável/
// renomeável como antes; sem textos internos.
//
// ADENDO 7 (2027-01-01, v10): Yank testou a v9 e achou pouco
// espaço no círculo maior para aparecerem todas as referências.
// Autorizou o próximo passo na mesma proporção: círculo maior
// ampliado mais uma vez por φ — raio R·φ² = 372·2,618 ≈ 973,9,
// concêntrico, Atlas centrado/intocado. O círculo anterior R·φ
// (≈601,9) fica como anel de referência intermediário discreto,
// para não perder a referência da v9. Territórios redistribuídos
// no anel maior mantendo a posição relativa na faixa (mesma
// fração entre borda do Atlas e borda externa) e tamanho ×φ,
// arco O/NO/N lado Américas, Austrália aberto, costa v9 mantida.
// Espiral espelhada do Mar Morto continua na medida correta até
// a nova barreirinha R·φ² (varredura ~390,2°, saída ~39,7°).
// Posições salvas antigas (dx/dy da v9) são migradas ×φ e
// limitadas ao anel novo; salvamentos novos gravam versao:10.
//
// ADENDO 8 (2027-01-01, v11): Yank pediu uma segunda espiral de
// proporção áurea saindo do centro norte do mapa, em outra cor,
// para comparar com a vermelha espelhada do Mar Morto. Espiral
// logarítmica dourada/âmbar (#f2c14e), centrada no Atlas
// (400,400), ×φ a cada quarto de volta, mesmo sentido crescente
// da existente, início bem perto do centro/polo norte (r0=12 px,
// direção norte -90°, ponto 400/388) e corte exato na barreira
// externa R·φ²=973,9 (varredura ~822,3°, ~2,28 voltas, razão
// ~81,16, saída direção ~12,3° ESE). Toggle próprio embaixo de
// Trópicos + bloco sincronizado no painel; sem textos internos,
// camada desligada ao entrar e ativa ao Ampliar, como antes.
(function () {
  'use strict';
  var PHI = (1 + Math.sqrt(5)) / 2; // 1,6180339887 — cravado
  var CX = 400, CY = 400, R = 372;  // Atlas existente (não alterar)
  var R_PHI = R * PHI;              // 601,9 — anel intermediário (v9)
  var R_FORA = R * PHI * PHI;       // 973,9 — Novas Terras (v10)
  // Direção da bolinha na borda do Atlas (~28,4° p/ baixo-direita),
  // onde a espiral áurea fecha. Não desloca mais o círculo externo.
  var DIR_N = Math.hypot(0.24, 0.13);
  var DIR_X = 0.24 / DIR_N, DIR_Y = 0.13 / DIR_N;
  // CONCÊNTRICO: mesmo centro do Atlas. É isto que mantém o Atlas
  // no meio da tela e o espaço extra/Novas Terras ao redor dele.
  var OX = CX;                      // 400
  var OY = CY;                      // 400
  // Ponto da bolinha/âncora: (CX + R·DIR_X, CY + R·DIR_Y) ~ (727, 577)
  var NS = 'http://www.w3.org/2000/svg';
  var VIEWBOX_ORIGINAL = '0 0 800 800';
  var margem = 46;
  // Enquadramento ampliado CENTRADO no Atlas (400,400): ele não sai do
  // meio da tela; só abre espaço a mais em volta para as novas terras.
  var MEIO = R_FORA + margem; // alcança a borda externa concêntrica
  var VIEWBOX_AMPLIADO = [CX - MEIO, CY - MEIO, 2 * MEIO, 2 * MEIO].join(' ');

  function el(nome, attrs) {
    var n = document.createElementNS(NS, nome);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function circulo(g, r, cor, largura, tracejado) {
    var c = el('circle', { cx: OX, cy: OY, r: r.toFixed(2), fill: 'none',
      stroke: cor, 'stroke-width': largura, 'pointer-events': 'none' });
    if (tracejado) c.setAttribute('stroke-dasharray', tracejado);
    g.appendChild(c); return c;
  }

  function desenhar() {
    var giro = 18.94 * Math.PI / 180; // recalculado exato no pontinho
    var g = document.getElementById('camadaEspelhada');
    if (!g || g.dataset.pronta) return;
    g.dataset.pronta = '1';

    // Faixa de ampliação: só o espaço ENTRE a borda do Atlas e o
    // círculo externo. Dentro do Atlas não se desenha nada.
    var faixa = el('path', { fill: 'rgba(196,161,240,.06)', 'fill-rule': 'evenodd',
      'pointer-events': 'none',
      d: 'M ' + (OX - R_FORA) + ' ' + OY +
         ' a ' + R_FORA + ' ' + R_FORA + ' 0 1 0 ' + (2 * R_FORA) + ' 0' +
         ' a ' + R_FORA + ' ' + R_FORA + ' 0 1 0 ' + (-2 * R_FORA) + ' 0' +
         ' M ' + (CX - R) + ' ' + CY +
         ' a ' + R + ' ' + R + ' 0 1 0 ' + (2 * R) + ' 0' +
         ' a ' + R + ' ' + R + ' 0 1 0 ' + (-2 * R) + ' 0' });
    g.appendChild(faixa);

    // Círculo externo das Novas Terras (amarelo, como no print)
    circulo(g, R_FORA, '#c4a1f0', 4);
    // Anel de referência intermediário: o círculo maior da v9
    // (R·φ), discreto, para a referência anterior não se perder.
    circulo(g, R_PHI, 'rgba(196,161,240,.55)', 2, '10 8');
    // Meio da faixa em φ: R·√φ, tracejado, só referência de proporção
    circulo(g, R * Math.sqrt(PHI), 'rgba(196,161,240,.28)', 2, '8 8');

    // 12 marcas na faixa externa (mesma divisão da roda dos signos),
    // girando devagar em torno do centro, espelhadas.
    var marcas = el('g', { id: 'novasTerrasMarcas', 'pointer-events': 'none' });
    var rm = R_FORA - 42;
    for (var i = 0; i < 12; i++) {
      var a = i * 30 * Math.PI / 180;
      var x = OX + rm * Math.cos(a), y = OY + rm * Math.sin(a);
      marcas.appendChild(el('circle', { cx: x.toFixed(2), cy: y.toFixed(2),
        r: 6, fill: '#4ade80' }));
      marcas.appendChild(el('line', {
        x1: (OX + (rm - 52) * Math.cos(a)).toFixed(2), y1: (OY + (rm - 52) * Math.sin(a)).toFixed(2),
        x2: (OX + R_FORA * Math.cos(a)).toFixed(2), y2: (OY + R_FORA * Math.sin(a)).toFixed(2),
        stroke: 'rgba(74,222,128,.30)', 'stroke-width': 2 }));
    }
    g.appendChild(marcas);

    // Sem textos escritos nesta camada (pedido do Yank): nada de
    // título, subtítulo ou rótulos internos desenhados no mapa.

    // Ponto de tangência inferior-direito (âncora dos dois círculos)
    var ancora = el('g', { id: 'novasTerrasAncoraCratera',
      'pointer-events': 'none' });
    [16, 10, 5].forEach(function (rr, i) {
      ancora.appendChild(el('circle', { cx: (CX + R * DIR_X).toFixed(2),
        cy: (CY + R * DIR_Y).toFixed(2), r: rr,
        fill: i === 2 ? '#4ade80' : 'none',
        stroke: '#4ade80', 'stroke-width': 2.5 }));
    });
    g.appendChild(ancora);

    // Pontinho do continente pelas medidas do Atlas (lat/lon, mesma
    // projeção d3 dele) + proporção áurea no raio, saindo no sul até
    // a bolinha de tangência. Sem copiar design de referência.
    var projAtlas = null;
    if (window.d3 && d3.geoAzimuthalEquidistant) {
      projAtlas = d3.geoAzimuthalEquidistant().rotate([0, -90])
        .scale(R / Math.PI).translate([CX, CY]).clipAngle(180).angle(45);
    }
    function pontoAtlas(lat, lon) {
      if (projAtlas) { var pp = projAtlas([lon, lat]); if (pp) return pp; }
      var r = (90 - lat) / 180 * R, a = (lon - 90) * Math.PI / 180;
      return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
    }
    var continente = pontoAtlas(31.5, 35.5); // Mar Morto, Israel — início φ
    // Giro que fecha a orientação: direção Mar Morto -> direção cratera
    giro = Math.atan2(DIR_Y, DIR_X) -
      Math.atan2(continente[1] - CY, continente[0] - CX); // +18,94°
    function phiGiro(ponto) {
      var dx = ponto[0] - CX, dy = ponto[1] - CY;
      return [CX + (dx * Math.cos(giro) - dy * Math.sin(giro)) * PHI,
              CY + (dx * Math.sin(giro) + dy * Math.cos(giro)) * PHI];
    }
    var phiPonto = phiGiro(continente);
    var bolinhaSul = [CX + R * DIR_X, CY + R * DIR_Y]; // tangência
    // Medida (interna, sem texto no mapa): Mar Morto -> bolinha
    // vermelha marcada com caneta no Paint.
    var distMedida = Math.hypot(bolinhaSul[0] - continente[0],
      bolinhaSul[1] - continente[1]);
    var erroPhi = Math.hypot(bolinhaSul[0] - phiPonto[0],
      bolinhaSul[1] - phiPonto[1]);

    // ESPIRAL ÁUREA ESPELHADA (quiralidade invertida vs. v7),
    // logarítmica centrada no Atlas: raio ×φ a cada quarto de
    // volta (90°), sem ajuste escondido. Começa exata no Mar Morto
    // (lat 31,5, lon 35,5 -> ~519,2/420,0, r=120,9, direção 9,5°),
    // sentido CRESCENTE (leste -> sul -> oeste -> norte -> NE),
    // distanciando como se fosse infinita até o corte exato na
    // barreirinha: borda do círculo grande Novas Terras (R·φ²
    // desde a v10; cruza o anel intermediário R·φ no caminho).
    // NÃO passa por Santa Catarina (lat -27,5, lon -50,5 ->
    // ~376,7/641,7, r=242,8, direção 95,5°) — instrução do Yank:
    // não precisa passar por cima, faz na medida correta. Na
    // direção de SC (varredura 86°) ela está em r=191,5, curta
    // 51,3 px; distância mínima ao ponto de SC ~49,6 px.
    //   varredura total = 90° · log(R·φ²/r0)/log(φ)  (~390,2°,
    //   uma volta completa + ~30,2°; saída direção ~39,7°)
    var santaCatarina = pontoAtlas(-27.5, -50.5);
    var rSC = Math.hypot(santaCatarina[0] - CX, santaCatarina[1] - CY);
    var raioInicial = Math.hypot(continente[0] - CX,
      continente[1] - CY); // Mar Morto, ~120,9 px
    var angInicial = Math.atan2(continente[1] - CY,
      continente[0] - CX); // ~9,5°
    var varreduraGraus = 90 * Math.log(R_FORA / raioInicial) /
      Math.log(PHI); // ~390,2° até a nova barreira R·φ²
    var razaoEspiral = R_FORA / raioInicial; // ~8,055
    var polo = [CX, CY]; // espiral centrada no Atlas
    var pontosEspiral = [];
    var distMinSC = Infinity, varreduraMinSC = 0;
    for (var passo = 0; passo < varreduraGraus; passo += 2) {
      var rrEsp = raioInicial * Math.pow(PHI, passo / 90);
      var aaEsp = angInicial + passo * Math.PI / 180; // espelhada: +
      var pxEsp = polo[0] + rrEsp * Math.cos(aaEsp);
      var pyEsp = polo[1] + rrEsp * Math.sin(aaEsp);
      pontosEspiral.push(pxEsp.toFixed(1) + ',' + pyEsp.toFixed(1));
      var dSC = Math.hypot(pxEsp - santaCatarina[0],
        pyEsp - santaCatarina[1]);
      if (dSC < distMinSC) { distMinSC = dSC; varreduraMinSC = passo; }
    }
    var angFinal = angInicial + varreduraGraus * Math.PI / 180;
    var pontoBarreira = [CX + R_FORA * Math.cos(angFinal),
      CY + R_FORA * Math.sin(angFinal)];
    pontosEspiral.push(pontoBarreira[0].toFixed(1) + ',' +
      pontoBarreira[1].toFixed(1));
    var pontoInicial = continente; // início exato no Mar Morto

    var medida = el('g', { id: 'novasTerrasMedida',
      'pointer-events': 'none' });
    medida.appendChild(el('polyline', {
      points: pontosEspiral.join(' '), fill: 'none',
      stroke: '#ff5a5a', 'stroke-width': 2.5,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    // Início discreto no Mar Morto e corte na barreira (sem textos).
    medida.appendChild(el('circle', { cx: pontoInicial[0],
      cy: pontoInicial[1], r: 5, fill: '#ff5a5a', stroke: '#fff',
      'stroke-width': 2 }));
    medida.appendChild(el('circle', { cx: pontoBarreira[0],
      cy: pontoBarreira[1], r: 5, fill: '#ff5a5a', stroke: '#fff',
      'stroke-width': 2 }));
    g.appendChild(medida);

    // SEGUNDA ESPIRAL ÁUREA (v11): dourada/âmbar, saindo do
    // centro norte para comparar com a vermelha do Mar Morto.
    // Logarítmica centrada no Atlas, ×φ/quarto de volta, mesmo
    // sentido crescente, início r0=12 px direção norte (-90°),
    // corte exato na barreira R·φ². Sem textos no mapa.
    var raioNorte0 = 12;
    var angNorte0 = -Math.PI / 2; // norte
    var varreduraNorte = 90 * Math.log(R_FORA / raioNorte0) /
      Math.log(PHI); // ~822,3°
    var razaoNorte = R_FORA / raioNorte0; // ~81,16
    var pontosNorte = [];
    for (var passoN = 0; passoN < varreduraNorte; passoN += 2) {
      var rrN = raioNorte0 * Math.pow(PHI, passoN / 90);
      var aaN = angNorte0 + passoN * Math.PI / 180;
      pontosNorte.push((CX + rrN * Math.cos(aaN)).toFixed(1) + ',' +
        (CY + rrN * Math.sin(aaN)).toFixed(1));
    }
    var angNorteFinal = angNorte0 + varreduraNorte * Math.PI / 180;
    var pontoNorteInicial = [CX + raioNorte0 * Math.cos(angNorte0),
      CY + raioNorte0 * Math.sin(angNorte0)]; // (400, 388)
    var pontoNorteBarreira = [CX + R_FORA * Math.cos(angNorteFinal),
      CY + R_FORA * Math.sin(angNorteFinal)];
    pontosNorte.push(pontoNorteBarreira[0].toFixed(1) + ',' +
      pontoNorteBarreira[1].toFixed(1));
    var espiralNorte = el('g', { id: 'novasTerrasEspiralNorte',
      'pointer-events': 'none' });
    espiralNorte.appendChild(el('polyline', {
      points: pontosNorte.join(' '), fill: 'none',
      stroke: '#f2c14e', 'stroke-width': 2.5,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    espiralNorte.appendChild(el('circle', {
      cx: pontoNorteInicial[0], cy: pontoNorteInicial[1], r: 5,
      fill: '#f2c14e', stroke: '#fff', 'stroke-width': 2 }));
    espiralNorte.appendChild(el('circle', {
      cx: pontoNorteBarreira[0], cy: pontoNorteBarreira[1], r: 5,
      fill: '#f2c14e', stroke: '#fff', 'stroke-width': 2 }));
    g.appendChild(espiralNorte);

    window.AtlasNovasTerrasMedida = {
      marMorto: continente, bolinha: bolinhaSul,
      distanciaPx: distMedida, distanciaEmR: distMedida / R,
      pontoPhiRadial: phiPonto, erroPhiPx: erroPhi,
      raioAtlas: R, raioAnelIntermediarioPhi: R_PHI,
      raioNovasTerras: R_FORA, phi: PHI,
      espiral: { polo: polo, raioInicialPx: raioInicial,
        inicio: 'Mar Morto (lat 31,5, lon 35,5)',
        pontoInicial: pontoInicial,
        anguloInicialGraus: angInicial * 180 / Math.PI,
        santaCatarina: santaCatarina, raioSCPx: rSC,
        distanciaMinimaSCPx: distMinSC,
        varreduraDistanciaMinimaSCGraus: varreduraMinSC,
        raioFinalPx: R_FORA, pontoBarreira: pontoBarreira,
        anguloFinalGraus: angFinal * 180 / Math.PI,
        varreduraGraus: varreduraGraus,
        voltas: varreduraGraus / 360, razaoTotal: razaoEspiral,
        crescimentoPorQuartoDeVolta: PHI,
        sentido: 'espelhada crescente: leste-sul-oeste-norte-NE',
        fechaEm: pontoBarreira },
      espiralCentroNorte: { polo: [CX, CY],
        raioInicialPx: raioNorte0,
        inicio: 'centro norte (polo norte, r=12px, direção -90°)',
        pontoInicial: pontoNorteInicial,
        anguloInicialGraus: -90,
        raioFinalPx: R_FORA, pontoBarreira: pontoNorteBarreira,
        anguloFinalGraus: angNorteFinal * 180 / Math.PI,
        varreduraGraus: varreduraNorte,
        voltas: varreduraNorte / 360, razaoTotal: razaoNorte,
        crescimentoPorQuartoDeVolta: PHI,
        cor: '#f2c14e',
        sentido: 'crescente (mesmo da espelhada do Mar Morto)',
        fechaEm: pontoNorteBarreira } };

    // Referência: árvore central / eixo estrutural no centro do Atlas.
    // Anel transparente ao redor — não cobre nem apaga a árvore.
    var anelArvore = circulo(g, 18, 'rgba(196,161,240,.9)', 2, '4 4');
    anelArvore.setAttribute('cx', CX); anelArvore.setAttribute('cy', CY);

    // Territórios novos EDITÁVEIS, só na faixa externa (fora do Atlas).
    // Arrastar = mover; duplo clique = renomear; salva no navegador.
    var territorios = el('g', { id: 'novasTerrasTerritorios' });
    var salvos = {};
    try { salvos = JSON.parse(localStorage.getItem(
      'atlas-novas-terras-territorios') || '{}'); } catch (e) { salvos = {}; }
    // Terras extras em arco externo a oeste/noroeste/norte do disco
    // interno (lado das Américas cheio; lado da Austrália aberto).
    // Só posição/porte geral vêm das referências combinadas; o
    // desenho é genérico, no estilo do Atlas, sem copiar o design
    // do mapa de referência. v10: redistribuídos no anel maior
    // (R..R·φ²) mantendo a posição relativa na faixa — mesma
    // fração entre a borda do Atlas e a borda externa que tinham
    // na v9 (505/515/510 na faixa 372..601,9 viram ~720/746/733
    // na faixa 372..973,9) — e tamanho ×φ (105/88/76 -> 170/142/
    // 123), com folga radial (envelope ~595..851, dentro do anel)
    // para todas as referências aparecerem sem apertar.
    var molde = [
      { id: 'territorio-1', nome: 'Terra externa NO (provisório)', ang: -118, dist: 720, tam: 170, alonga: 1.7, semente: 1.7 },
      { id: 'territorio-2', nome: 'Terra externa O (provisório)', ang: -168, dist: 746, tam: 142, alonga: 1.5, semente: 4.3 },
      { id: 'territorio-3', nome: 'Terra externa N (provisório)', ang: -68,  dist: 733, tam: 123, alonga: 1.4, semente: 7.9 }
    ];

    // Costa de continente: raio modulado por harmônicas de várias
    // frequências (cabos/baías grandes + recorte fino) e saliências
    // localizadas (penínsulas) e reentrâncias (golfos) genéricas.
    // Envelope igual ao bloco antigo: fator ~0,45–1,02 do tam, com
    // o mesmo alongamento tangencial — mesma proporção geral.
    function fatorCosta(t, aa) {
      var s = t.semente;
      var f = 0.74
        + 0.13 * Math.sin(aa * 3 + s)
        + 0.09 * Math.sin(aa * 5 + s * 2.1)
        + 0.055 * Math.sin(aa * 8 + s * 3.7)
        + 0.035 * Math.sin(aa * 13 + s * 5.3)
        + 0.02 * Math.sin(aa * 21 + s * 7.1);
      // Penínsulas (saliências estreitas) e baías (recortes).
      var feicoes = [
        [0.4 + s, 0.16, 0.16], [2.5 + s, 0.13, 0.20],
        [4.4 + s, 0.15, 0.14], [1.5 + s, -0.15, 0.22],
        [3.6 + s, -0.13, 0.18], [5.6 + s, -0.11, 0.24]
      ];
      feicoes.forEach(function (fe) {
        var d = Math.atan2(Math.sin(aa - fe[0]), Math.cos(aa - fe[0]));
        f += fe[1] * Math.exp(-(d * d) / (2 * fe[2] * fe[2]));
      });
      return Math.max(0.42, Math.min(1.02, f));
    }
    // Ponto da costa já no referencial do mapa: alonga tangencial
    // (arco externo) e gira para acompanhar a faixa, como antes.
    function pontoCosta(t, cx, cy, a, aa, escala) {
      var rr = t.tam * fatorCosta(t, aa) * (escala || 1);
      var ex = rr * Math.cos(aa) * (t.alonga || 1);
      var ey = rr * Math.sin(aa) * 0.72;
      var ca = Math.cos(a + Math.PI / 2), sa = Math.sin(a + Math.PI / 2);
      return [cx + ex * ca - ey * sa, cy + ex * sa + ey * ca];
    }
    function caminhoCosta(t, cx, cy, a, escala) {
      var N = 72, d = '';
      for (var i = 0; i <= N; i++) {
        var p = pontoCosta(t, cx, cy, a, i / N * Math.PI * 2, escala);
        d += (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ' ' +
          p[1].toFixed(1);
      }
      return d + 'Z';
    }

    molde.forEach(function (t) {
      var a = t.ang * Math.PI / 180;
      var cx = OX + t.dist * Math.cos(a), cy = OY + t.dist * Math.sin(a);
      var salvo = salvos[t.id] || {};
      var dx = salvo.dx || 0, dy = salvo.dy || 0;
      // Migração v9 -> v10: dx/dy salvos eram relativos aos
      // centros antigos (anel menor). Escala o deslocamento por φ
      // (mesma proporção no anel maior) e limita o centro final
      // ao anel novo, para posição antiga não apertar nem sair
      // da faixa. Salvamentos da v10 trazem versao:10 e entram
      // como estão. Nome renomeado é preservado sempre.
      if (salvo.versao !== 10 && (dx || dy)) {
        dx *= PHI; dy *= PHI;
        var vx = (cx + dx) - OX, vy = (cy + dy) - OY;
        var vr = Math.hypot(vx, vy);
        var vrLimite = Math.max(R + 90, Math.min(R_FORA - 90, vr));
        if (vr > 0 && vrLimite !== vr) {
          dx = OX + vx * vrLimite / vr - cx;
          dy = OY + vy * vrLimite / vr - cy;
        }
      }
      var nome = salvo.nome || t.nome;
      // Nome provisório/interno não aparece escrito no mapa; só um
      // nome que o usuário realmente renomeou é mostrado. A edição
      // (arrastar/renomear) continua igual.
      var nomeVisivel = (salvo.nome &&
        salvo.nome.indexOf('(provisório)') === -1) ? salvo.nome : '';
      // Continente editável: costa irregular (72 pontos), mesmo
      // centro/tamanho geral do bloco anterior, estilo do Atlas.
      var forma = el('path', { d: caminhoCosta(t, cx, cy, a, 1),
        fill: '#2e2340', stroke: '#c4a1f0',
        'stroke-width': 2.5, 'stroke-linejoin': 'round',
        'data-territorio': t.id,
        style: 'cursor:move' });
      // Relevo discreto: contorno interno seguindo a costa (só
      // textura de terra, sem texto) e ilhotas costeiras dentro do
      // mesmo envelope geral. Não recebem clique: arrastar é na
      // forma principal e o grupo inteiro se move junto.
      var relevo = el('path', { d: caminhoCosta(t, cx, cy, a, 0.68),
        fill: 'none', stroke: 'rgba(196,161,240,.35)',
        'stroke-width': 1.5, 'stroke-linejoin': 'round',
        'pointer-events': 'none' });
      var ilhotas = el('g', { 'pointer-events': 'none' });
      [[0.9, 1.12, 9], [2.9, 1.08, 7], [5.1, 1.14, 6]].forEach(
        function (ilha) {
          var p = pontoCosta(t, cx, cy, a, ilha[0] + t.semente,
            ilha[1]);
          var mini = { tam: ilha[2], alonga: 1.3,
            semente: t.semente + ilha[0] };
          ilhotas.appendChild(el('path', {
            d: caminhoCosta(mini, p[0], p[1], a, 1),
            fill: '#2e2340', stroke: '#c4a1f0',
            'stroke-width': 1.8, 'stroke-linejoin': 'round' }));
        });
      var rot = el('text', { x: cx, y: cy, 'text-anchor': 'middle',
        fill: '#f0e9fb', 'font-size': 24, 'font-weight': 'bold',
        'pointer-events': 'none',
        style: 'paint-order:stroke;stroke:rgba(0,0,0,.65);stroke-width:3px' });
      rot.textContent = nomeVisivel;
      var grupo = el('g', { 'data-territorio-grupo': t.id,
        transform: 'translate(' + dx + ' ' + dy + ')' });
      grupo.appendChild(forma); grupo.appendChild(relevo);
      grupo.appendChild(ilhotas); grupo.appendChild(rot);
      territorios.appendChild(grupo);

      function salvar() {
        salvos[t.id] = { dx: dx, dy: dy, nome: nome, versao: 10 };
        try { localStorage.setItem('atlas-novas-terras-territorios',
          JSON.stringify(salvos)); } catch (e) {}
      }
      forma.addEventListener('pointerdown', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var svg = document.getElementById('map');
        var inicio = { x: ev.clientX, y: ev.clientY, dx: dx, dy: dy };
        var escala = 1;
        try {
          var m = svg.getScreenCTM(); if (m) escala = 1 / m.a;
        } catch (e) {}
        function mover(e2) {
          dx = inicio.dx + (e2.clientX - inicio.x) * escala;
          dy = inicio.dy + (e2.clientY - inicio.y) * escala;
          grupo.setAttribute('transform',
            'translate(' + dx.toFixed(1) + ' ' + dy.toFixed(1) + ')');
        }
        function soltar() {
          window.removeEventListener('pointermove', mover);
          window.removeEventListener('pointerup', soltar);
          salvar();
        }
        window.addEventListener('pointermove', mover);
        window.addEventListener('pointerup', soltar);
      });
      forma.addEventListener('dblclick', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var novo = window.prompt('Nome do território:', nome);
        if (novo) { nome = novo; rot.textContent = nome; salvar(); }
      });
    });
    g.appendChild(territorios);
    window.AtlasNovasTerrasTerritorios = {
      exportar: function () { return JSON.stringify(salvos, null, 2); },
      importar: function (json) {
        try { localStorage.setItem('atlas-novas-terras-territorios',
          typeof json === 'string' ? json : JSON.stringify(json));
          location.reload(); } catch (e) {}
      }
    };

    // Rotação TRAVADA das marcas no giro que fecha a orientação
    // (+18,94°): continentes do mesmo lado, sem girar solto.
    marcas.setAttribute('transform', 'rotate(' +
      (giro * 180 / Math.PI).toFixed(2) + ' ' + OX + ' ' + OY + ')');
  }

  // Controle original (único): o espelho de camadas pode clonar o
  // checkbox, então nunca usar querySelector genérico aqui.
  function caixaOriginal() {
    return document.querySelector(
      '#novasTerrasControles [data-layer="espelhada"]') ||
      document.querySelector('#layerControls [data-layer="espelhada"]');
  }
  function sincronizarEspelhos(ligada) {
    document.querySelectorAll(
      '[data-layer="espelhada"], [data-atlas-control="layer.espelhada"]'
    ).forEach(function (c) { if (c.checked !== ligada) c.checked = ligada; });
  }

  // Estado único da medida: bloco do painel Novas Terras φ, toggle
  // da lista principal (embaixo de Trópicos) e clones/espelhos.
  function medidaLigada() {
    var alvo = document.getElementById('novasTerrasMedida');
    return !alvo || alvo.style.display !== 'none';
  }
  function aplicarMedida(ligada) {
    var alvo = document.getElementById('novasTerrasMedida');
    if (alvo) alvo.style.display = ligada ? '' : 'none';
    document.querySelectorAll(
      '[data-novas-terras-bloco="novasTerrasMedida"], ' +
      '[data-medida-phi-toggle]'
    ).forEach(function (c) { if (c.checked !== ligada) c.checked = ligada; });
  }

  // Estado único da espiral centro norte (v11): bloco do painel,
  // toggle da lista principal e clones/espelhos.
  function norteLigada() {
    var alvo = document.getElementById('novasTerrasEspiralNorte');
    return !alvo || alvo.style.display !== 'none';
  }
  function aplicarNorte(ligada) {
    var alvo = document.getElementById('novasTerrasEspiralNorte');
    if (alvo) alvo.style.display = ligada ? '' : 'none';
    document.querySelectorAll(
      '[data-novas-terras-bloco="novasTerrasEspiralNorte"], ' +
      '[data-espiral-norte-toggle]'
    ).forEach(function (c) { if (c.checked !== ligada) c.checked = ligada; });
  }

  // Insere "Espiral φ — Mar Morto (espelhada)" embaixo do item
  // Trópicos, onde ele existir: lista principal (#layerControls) e
  // clones/espelhos do shell (painel visível de camadas). Mesmo
  // markup/classes dos vizinhos (label.layeritem + swatch). Sem
  // data-layer para não cair no handler genérico de camadas.
  function inserirToggleMedida() {
    var ancoras = document.querySelectorAll(
      '#layerControls [data-layer="tropics"], ' +
      '[data-atlas-control="layer.tropics"]');
    var inseriu = false;
    ancoras.forEach(function (cb) {
      var rotulo = cb.closest('label') || cb.parentElement;
      if (!rotulo || !rotulo.parentElement) return;
      var seguinte = rotulo.nextElementSibling;
      if (seguinte && seguinte.hasAttribute('data-medida-phi-item')) {
        inseriu = true; return;
      }
      var lab = document.createElement('label');
      lab.className = rotulo.className || 'layeritem';
      lab.setAttribute('data-medida-phi-item', '1');
      lab.title = 'Espiral áurea espelhada saindo do Mar Morto ' +
        'até a barreira das Novas Terras φ';
      var toggle = document.createElement('input');
      toggle.type = 'checkbox';
      toggle.checked = medidaLigada();
      toggle.setAttribute('data-medida-phi-toggle', '1');
      toggle.addEventListener('change', function () {
        aplicarMedida(toggle.checked);
      });
      var swatch = document.createElement('i');
      swatch.className = 'swatch';
      swatch.style.setProperty('--swatch', '#ff5a5a');
      lab.append(toggle, swatch,
        document.createTextNode('Espiral φ — Mar Morto (espelhada)'));
      rotulo.parentElement.insertBefore(lab, rotulo.nextSibling);
      inseriu = true;
    });
    return inseriu;
  }

  // Insere "Espiral φ — Centro norte" logo depois do toggle do
  // Mar Morto (ambos embaixo de Trópicos); se ele ainda não
  // existir, logo embaixo de Trópicos. Mesmo padrão, sem IDs.
  function inserirToggleNorte() {
    var ancoras = document.querySelectorAll(
      '#layerControls [data-layer="tropics"], ' +
      '[data-atlas-control="layer.tropics"]');
    var inseriu = false;
    ancoras.forEach(function (cb) {
      var rotulo = cb.closest('label') || cb.parentElement;
      if (!rotulo || !rotulo.parentElement) return;
      var seguinte = rotulo.nextElementSibling;
      var ancora = rotulo;
      if (seguinte && seguinte.hasAttribute('data-medida-phi-item')) {
        ancora = seguinte;
        seguinte = seguinte.nextElementSibling;
      }
      if (seguinte && seguinte.hasAttribute('data-espiral-norte-item')) {
        inseriu = true; return;
      }
      var lab = document.createElement('label');
      lab.className = rotulo.className || 'layeritem';
      lab.setAttribute('data-espiral-norte-item', '1');
      lab.title = 'Espiral áurea dourada saindo do centro norte ' +
        'até a barreira das Novas Terras φ';
      var toggle = document.createElement('input');
      toggle.type = 'checkbox';
      toggle.checked = norteLigada();
      toggle.setAttribute('data-espiral-norte-toggle', '1');
      toggle.addEventListener('change', function () {
        aplicarNorte(toggle.checked);
      });
      var swatch = document.createElement('i');
      swatch.className = 'swatch';
      swatch.style.setProperty('--swatch', '#f2c14e');
      lab.append(toggle, swatch,
        document.createTextNode('Espiral φ — Centro norte'));
      ancora.parentElement.insertBefore(lab, ancora.nextSibling);
      inseriu = true;
    });
    return inseriu;
  }

  function aplicarEstado() {
    var caixa = caixaOriginal();
    var g = document.getElementById('camadaEspelhada');
    var svg = document.getElementById('map');
    if (!caixa || !g) return;
    var ligada = caixa.checked;
    // Começa desligada e só aparece ao ampliar/marcar. !important
    // para nenhum outro módulo reexibir a camada por engano.
    if (ligada) { g.style.removeProperty('display'); }
    else { g.style.setProperty('display', 'none', 'important'); }
    g.setAttribute('aria-hidden', String(!ligada));
    sincronizarEspelhos(ligada);
    var botao = document.getElementById('btnNovasTerras');
    if (botao) {
      botao.setAttribute('aria-pressed', String(ligada));
      botao.textContent = ligada
        ? 'φ Desampliar — voltar ao Atlas'
        : 'φ Ampliar — Novas Terras';
      botao.title = 'Novas Terras φ: abre espaço fora do Atlas ' +
        '(diferente da expansão experimental ◌ de 150%)';
      botao.setAttribute('aria-label', botao.title);
    }
    // Só o enquadramento muda; o Atlas em si não é tocado e fica
    // sempre centrado. O viewBox ampliado é quadrado e centrado em
    // (400,400) — o mesmo centro do Atlas e do círculo externo
    // concêntrico — e xMidYMid garante o centro mesmo se a janela
    // do mapa não for quadrada. Desampliar restaura o original.
    if (svg) {
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svg.setAttribute('viewBox', ligada ? VIEWBOX_AMPLIADO : VIEWBOX_ORIGINAL);
    }
  }

  // Move botão + checkbox (os originais, sem duplicar IDs) para o
  // painel visível de camadas; se ele ainda não existir, usa a
  // janela Superfície; em último caso, um cartão sobre o mapa.
  // A seção abaixo do mapa é inalcançável no shell em tela cheia.
  function moverControles() {
    var caixa = caixaOriginal();
    var botao = document.getElementById('btnNovasTerras');
    if (!caixa || !botao) return false;
    var rotulo = caixa.closest('label') || caixa.parentElement;
    var caixa2 = document.getElementById('novasTerrasControles');
    if (!caixa2) {
      caixa2 = document.createElement('div');
      caixa2.id = 'novasTerrasControles';
      caixa2.setAttribute('role', 'group');
      caixa2.setAttribute('aria-label', 'Novas Terras φ — ampliação');
      caixa2.style.cssText = 'display:grid;gap:6px;margin:8px 0;' +
        'padding:10px;border:1px solid var(--accent,#c4a1f0);' +
        'border-radius:8px;background:var(--soft,#221a2e)';
      var titulo = document.createElement('strong');
      titulo.textContent = 'Superfície · Novas Terras φ';
      titulo.style.cssText = 'font-size:12px;color:var(--accent,#c4a1f0)';
      var dica = document.createElement('small');
      dica.textContent = 'Ampliar abre espaço fora do Atlas, sem ' +
        'mexer no mapa que já existe.';
      dica.style.cssText = 'color:var(--muted,#a996c0);font-size:11px';
      caixa2.append(titulo, dica);
      // Blocos liga/desliga no padrão das camadas do Atlas.
      [['novasTerrasMedida', 'Espiral φ (Mar Morto, espelhada)'],
       ['novasTerrasEspiralNorte', 'Espiral φ (Centro norte)'],
       ['novasTerrasTerritorios', 'Territórios novos (editáveis)'],
       ['novasTerrasMarcas', 'Marcas φ (12)']].forEach(function (bloco) {
        var lab = document.createElement('label');
        lab.className = 'layeritem';
        lab.style.cssText = 'display:flex;gap:6px;align-items:center;' +
          'font-size:12px;cursor:pointer';
        var cb = document.createElement('input');
        cb.type = 'checkbox'; cb.checked = true;
        cb.dataset.novasTerrasBloco = bloco[0];
        cb.addEventListener('change', function () {
          if (bloco[0] === 'novasTerrasMedida') {
            aplicarMedida(cb.checked); // sincroniza lista principal
            return;
          }
          if (bloco[0] === 'novasTerrasEspiralNorte') {
            aplicarNorte(cb.checked); // sincroniza lista principal
            return;
          }
          var alvo = document.getElementById(bloco[0]);
          if (alvo) alvo.style.display = cb.checked ? '' : 'none';
        });
        lab.append(cb, document.createTextNode(bloco[1]));
        caixa2.append(lab);
      });
    }
    if (rotulo && rotulo.parentElement !== caixa2) caixa2.append(rotulo);
    if (botao.parentElement !== caixa2) caixa2.append(botao);
    botao.style.marginTop = '0';
    botao.style.width = '100%';

    var painel = document.getElementById('atlasLayerPanel');
    var espelho = document.getElementById('atlasLayerMirror');
    if (painel) {
      if (caixa2.parentElement !== painel) {
        if (espelho && espelho.parentElement === painel) {
          painel.insertBefore(caixa2, espelho);
        } else { painel.append(caixa2); }
      }
      return true;
    }
    var superficie = document.querySelector('#a84-superficie .a84-body');
    if (superficie) {
      if (caixa2.parentElement !== superficie) superficie.prepend(caixa2);
      return true;
    }
    var wrap = document.getElementById('mapwrap');
    if (wrap && caixa2.parentElement !== wrap) {
      caixa2.style.position = 'absolute';
      caixa2.style.left = '12px';
      caixa2.style.bottom = '12px';
      caixa2.style.zIndex = '4500';
      caixa2.style.maxWidth = '240px';
      wrap.append(caixa2);
    }
    return false;
  }

  function iniciar() {
    var caixa = caixaOriginal();
    // Estado inicial sempre desligado, mesmo se algum preset ou
    // espelho tiver marcado o checkbox antes deste script.
    if (caixa) caixa.checked = false;
    desenhar();
    moverControles();
    inserirToggleMedida();
    inserirToggleNorte();
    if (caixa) caixa.addEventListener('change', aplicarEstado);
    // Espelhos/clones do painel de camadas sincronizam com o original.
    document.addEventListener('change', function (ev) {
      var t = ev.target;
      if (!t) return;
      // Clones do toggle de medida (sem listener próprio) também
      // mandam no mesmo estado único.
      if (t.hasAttribute && t.hasAttribute('data-medida-phi-toggle')) {
        aplicarMedida(t.checked);
        return;
      }
      if (t.hasAttribute && t.hasAttribute('data-espiral-norte-toggle')) {
        aplicarNorte(t.checked);
        return;
      }
      if (t === caixa || !caixa) return;
      if (t.dataset && (t.dataset.layer === 'espelhada' ||
          t.dataset.atlasControl === 'layer.espelhada')) {
        caixa.checked = t.checked;
        aplicarEstado();
      }
    });
    var botao = document.getElementById('btnNovasTerras');
    if (botao && caixa) botao.addEventListener('click', function () {
      caixa.checked = !caixa.checked;
      caixa.dispatchEvent(new Event('change', { bubbles: true }));
      aplicarEstado();
    });
    aplicarEstado();
    // O shell monta os painéis no load: tenta de novo até o botão
    // estar no painel visível (sem duplicar controles).
    var tentativas = 0;
    var relogio = setInterval(function () {
      tentativas++;
      var pronto = moverControles();
      inserirToggleMedida();
      inserirToggleNorte();
      if (pronto || tentativas >= 20) clearInterval(relogio);
      aplicarEstado();
    }, 500);
    window.addEventListener('load', function () {
      moverControles();
      inserirToggleMedida();
      inserirToggleNorte();
      aplicarEstado();
    }, { once: true });
    // Se o shell remontar a lista de camadas (espelho), o toggle
    // volta para embaixo de Trópicos, sem duplicar.
    if (window.MutationObserver && document.body) {
      var pendente = false;
      new MutationObserver(function () {
        if (pendente) return;
        pendente = true;
        setTimeout(function () {
          pendente = false;
          inserirToggleMedida();
      inserirToggleNorte();
        }, 300);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else { iniciar(); }

  window.AtlasNovasTerras = { PHI: PHI, R_ATLAS: R,
    R_ANEL_INTERMEDIARIO_PHI: R_PHI, R_NOVAS_TERRAS: R_FORA,
    CENTRO_ATLAS: [CX, CY], CENTRO_NOVAS_TERRAS: [OX, OY] };
})();
