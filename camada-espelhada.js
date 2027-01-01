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
//   certinha na bolinha/cratera grifada de vermelho (tangência).
// - ADENDO (2027-01-01): medida Mar Morto -> bolinha vermelha marcada
//   com caneta no Paint desenhada e rotulada com as medidas reais
//   (260,6 px = 0,70·R; círculo de raio igual a essa distância,
//   centrado no Mar Morto, passa pela bolinha). HONESTO: essa
//   distância NÃO é φ·R (601,9) nem fecha o φ radial do Mar Morto
//   (ponto φ cai 176,4 px antes da bolinha, ângulo fechado pelo
//   giro). Os círculos do Atlas/Novas Terras seguem R e R·φ com
//   tangência na bolinha; a medida é referência, sem ajuste escondido.
// - Blocos liga/desliga (padrão das camadas do Atlas) para: medida
//   Mar Morto->bolinha, territórios novos e marcas φ.
// - ADENDO 2 (2027-01-01): a opção de ativar/desativar a linha de
//   medida também fica na lista principal "Camadas do Atlas", logo
//   embaixo de "Trópicos", no mesmo padrão dos toggles vizinhos
//   (Trópicos, Céu Estelar, Visual/radial verde), sincronizada nos
//   dois sentidos com o bloco do painel Novas Terras φ.
// - Os novos territórios entram como camada EDITÁVEL por cima, só na
//   faixa externa: arrastar para mover, duplo clique para renomear,
//   posições salvas no navegador e exportáveis em JSON, para mexerem
//   depois e virarem parte do mapa.
// - A árvore central (eixo/polo no centro do Atlas) é referência:
//   não apagar nem cobrir. A faixa externa exclui o interior do Atlas
//   e o anel de referência ao redor do centro tem preenchimento
//   transparente.
//
// Deslocamento (correções do Diogo): os círculos NÃO são concêntricos;
// são excêntricos e quase tangentes no lado inferior-direito. Com φ
// cravado: externo de raio R_fora, Atlas interno de raio R_fora/φ, e o
// deslocamento entre centros para tangência interna é
// R_fora - R_fora/φ = 0,382·R_fora, na direção baixo-direita medida no
// print (~28° abaixo da horizontal). O desenho à mão mede razão ~1,45,
// ainda não φ exato; aqui o raio é ajustado para φ mantendo a direção
// do deslocamento e o ponto de tangência/âncora inferior-direito.
(function () {
  'use strict';
  var PHI = (1 + Math.sqrt(5)) / 2; // 1,6180339887 — cravado
  var CX = 400, CY = 400, R = 372;  // Atlas existente (não alterar)
  var R_FORA = R * PHI;             // 602,0 — Novas Terras
  // Tangência interna inferior-direita: deslocamento entre centros
  // = R_FORA - R = 229,9 (0,382·R_FORA), direção do print normalizada.
  var DESLOC = R_FORA - R;
  var DIR_N = Math.hypot(0.24, 0.13);
  var DIR_X = 0.24 / DIR_N, DIR_Y = 0.13 / DIR_N; // ~28,4° p/ baixo-direita
  var OX = CX - DESLOC * DIR_X;     // ~197,8
  var OY = CY - DESLOC * DIR_Y;     // ~290,5
  // Ponto de tangência/âncora: (CX + R·DIR_X, CY + R·DIR_Y) ~ (727, 577)
  var NS = 'http://www.w3.org/2000/svg';
  var VIEWBOX_ORIGINAL = '0 0 800 800';
  var margem = 46;
  // Enquadramento ampliado CENTRADO no Atlas (400,400): ele não sai do
  // meio da tela; só abre espaço a mais em volta para as novas terras.
  var MEIO = DESLOC + R_FORA + margem; // alcança a borda externa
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
    // Meio da faixa em φ: R·√φ, tracejado, só referência de proporção
    circulo(g, R * Math.sqrt(PHI), 'rgba(196,161,240,.45)', 2, '8 8');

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

    // Rótulos
    var rotulo = el('text', { x: OX, y: OY - R_FORA - 14, 'text-anchor': 'middle',
      fill: '#c4a1f0', 'font-size': 34, 'font-weight': 'bold',
      'letter-spacing': 6, 'pointer-events': 'none' });
    rotulo.textContent = 'NOVAS TERRAS';
    g.appendChild(rotulo);
    var sub = el('text', { x: OX, y: OY + R_FORA + 40, 'text-anchor': 'middle',
      fill: '#a996c0', 'font-size': 19, 'pointer-events': 'none' });
    sub.textContent = 'ampliação φ — Atlas × 1,618 (espaço ainda sem mapa)';
    g.appendChild(sub);

    // Ponto de tangência inferior-direito (âncora dos dois círculos)
    var ancora = el('g', { id: 'novasTerrasAncoraCratera',
      'pointer-events': 'none' });
    [16, 10, 5].forEach(function (rr, i) {
      ancora.appendChild(el('circle', { cx: (CX + R * DIR_X).toFixed(2),
        cy: (CY + R * DIR_Y).toFixed(2), r: rr,
        fill: i === 2 ? '#4ade80' : 'none',
        stroke: '#4ade80', 'stroke-width': 2.5 }));
    });
    var rotAncora = el('text', { x: CX + R * DIR_X - 12,
      y: CY + R * DIR_Y + 34, 'text-anchor': 'end', fill: '#4ade80',
      'font-size': 16, 'font-family': 'monospace',
      style: 'paint-order:stroke;stroke:rgba(0,0,0,.65);stroke-width:3px' });
    rotAncora.textContent = 'bolinha / cratera — âncora φ';
    ancora.appendChild(rotAncora);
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
    g.appendChild(el('polyline', {
      points: [continente, phiPonto, bolinhaSul]
        .map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '),
      fill: 'none', stroke: '#4ade80', 'stroke-width': 2.5,
      'stroke-dasharray': '7 5', 'pointer-events': 'none' }));
    g.appendChild(el('circle', { cx: continente[0], cy: continente[1], r: 6,
      fill: '#4ade80', stroke: '#fff', 'stroke-width': 2, 'pointer-events': 'none' }));
    g.appendChild(el('circle', { cx: phiPonto[0], cy: phiPonto[1], r: 5,
      fill: 'none', stroke: '#4ade80', 'stroke-width': 2.5, 'pointer-events': 'none' }));
    var rotCont = el('text', { x: continente[0] + 11, y: continente[1] - 9,
      fill: '#4ade80', 'font-size': 15, 'font-family': 'monospace',
      'pointer-events': 'none',
      style: 'paint-order:stroke;stroke:rgba(0,0,0,.65);stroke-width:3px' });
    rotCont.textContent = 'Mar Morto (Israel) — início φ → bolinha/cratera';
    g.appendChild(rotCont);
    // Medida do adendo: Mar Morto -> bolinha vermelha (caneta/Paint).
    var distMedida = Math.hypot(bolinhaSul[0] - continente[0],
      bolinhaSul[1] - continente[1]);
    var erroPhi = Math.hypot(bolinhaSul[0] - phiPonto[0],
      bolinhaSul[1] - phiPonto[1]);
    var medida = el('g', { id: 'novasTerrasMedida',
      'pointer-events': 'none' });
    medida.appendChild(el('circle', { cx: continente[0],
      cy: continente[1], r: distMedida.toFixed(2), fill: 'none',
      stroke: 'rgba(255,90,90,.55)', 'stroke-width': 2,
      'stroke-dasharray': '3 7' }));
    medida.appendChild(el('line', { x1: continente[0],
      y1: continente[1], x2: bolinhaSul[0], y2: bolinhaSul[1],
      stroke: '#ff5a5a', 'stroke-width': 2.5 }));
    var rotMedida = el('text', {
      x: (continente[0] + bolinhaSul[0]) / 2 + 14,
      y: (continente[1] + bolinhaSul[1]) / 2 - 12,
      fill: '#ff8a8a', 'font-size': 15, 'font-family': 'monospace',
      style: 'paint-order:stroke;stroke:rgba(0,0,0,.65);stroke-width:3px' });
    rotMedida.textContent = 'medida Mar Morto → bolinha: ' +
      distMedida.toFixed(1).replace('.', ',') + ' px = ' +
      (distMedida / R).toFixed(2).replace('.', ',') + '·R Atlas';
    medida.appendChild(rotMedida);
    var rotErro = el('text', { x: phiPonto[0] + 12, y: phiPonto[1] + 26,
      fill: '#ff8a8a', 'font-size': 14, 'font-family': 'monospace',
      style: 'paint-order:stroke;stroke:rgba(0,0,0,.65);stroke-width:3px' });
    rotErro.textContent = 'ponto φ radial: ' +
      erroPhi.toFixed(1).replace('.', ',') + ' px antes da bolinha';
    medida.appendChild(rotErro);
    g.appendChild(medida);
    window.AtlasNovasTerrasMedida = {
      marMorto: continente, bolinha: bolinhaSul,
      distanciaPx: distMedida, distanciaEmR: distMedida / R,
      pontoPhiRadial: phiPonto, erroPhiPx: erroPhi,
      raioAtlas: R, raioNovasTerras: R_FORA, phi: PHI };
    // Continentes de referência transformados com φ + giro travado,
    // do mesmo lado (sem espelhar): África com África, Austrália com
    // Austrália.
    [['África (mesmo lado)', 8, 20], ['Austrália (mesmo lado)', -25, 134]]
    .forEach(function (ref) {
      var q = phiGiro(pontoAtlas(ref[1], ref[2]));
      g.appendChild(el('circle', { cx: q[0], cy: q[1], r: 6,
        fill: '#2e2340', stroke: '#c4a1f0', 'stroke-width': 2.5,
        'pointer-events': 'none' }));
      var rt = el('text', { x: q[0] + 11, y: q[1] - 9, fill: '#c4a1f0',
        'font-size': 15, 'font-family': 'monospace',
        'pointer-events': 'none',
        style: 'paint-order:stroke;stroke:rgba(0,0,0,.65);stroke-width:3px' });
      rt.textContent = ref[0]; g.appendChild(rt);
    });

    // Referência: árvore central / eixo estrutural no centro do Atlas.
    // Anel transparente ao redor — não cobre nem apaga a árvore.
    var anelArvore = circulo(g, 18, 'rgba(196,161,240,.9)', 2, '4 4');
    anelArvore.setAttribute('cx', CX); anelArvore.setAttribute('cy', CY);
    var rotArvore = el('text', { x: CX + 24, y: CY - 20, fill: '#c4a1f0',
      'font-size': 15, 'pointer-events': 'none',
      style: 'paint-order:stroke;stroke:rgba(0,0,0,.65);stroke-width:3px' });
    rotArvore.textContent = 'árvore central (preservada)';
    g.appendChild(rotArvore);

    // Territórios novos EDITÁVEIS, só na faixa externa (fora do Atlas).
    // Arrastar = mover; duplo clique = renomear; salva no navegador.
    var territorios = el('g', { id: 'novasTerrasTerritorios' });
    var salvos = {};
    try { salvos = JSON.parse(localStorage.getItem(
      'atlas-novas-terras-territorios') || '{}'); } catch (e) { salvos = {}; }
    // Formas PROVISÓRIAS (interpretação): no mapa de referência as
    // terras extras formam um arco externo a oeste/noroeste/norte do
    // disco interno. Só posição/porte geral vêm daí; o desenho é no
    // estilo do Atlas, sem copiar o design de referência.
    var molde = [
      { id: 'territorio-1', nome: 'Terra externa NO (provisório)', ang: -118, dist: 505, tam: 105, alonga: 1.7 },
      { id: 'territorio-2', nome: 'Terra externa O (provisório)', ang: -168, dist: 515, tam: 88, alonga: 1.5 },
      { id: 'territorio-3', nome: 'Terra externa N (provisório)', ang: -68,  dist: 510, tam: 76, alonga: 1.4 }
    ];
    molde.forEach(function (t) {
      var a = t.ang * Math.PI / 180;
      var cx = OX + t.dist * Math.cos(a), cy = OY + t.dist * Math.sin(a);
      var salvo = salvos[t.id] || {};
      var dx = salvo.dx || 0, dy = salvo.dy || 0;
      var nome = salvo.nome || t.nome;
      // blob orgânico fechado (placeholder editável, sem referência ainda)
      var pts = [];
      for (var i = 0; i < 10; i++) {
        var aa = i / 10 * Math.PI * 2;
        var rr = t.tam * (0.72 + 0.28 * Math.sin(aa * 3 + t.tam));
        // alonga tangencialmente (arco externo), gira p/ acompanhar
        var ex = rr * Math.cos(aa) * (t.alonga || 1);
        var ey = rr * Math.sin(aa) * 0.72;
        var ca = Math.cos(a + Math.PI / 2), sa = Math.sin(a + Math.PI / 2);
        pts.push((cx + ex * ca - ey * sa).toFixed(1) + ',' +
                 (cy + ex * sa + ey * ca).toFixed(1));
      }
      var forma = el('polygon', { points: pts.join(' '),
        fill: '#2e2340', stroke: '#c4a1f0',
        'stroke-width': 2.5, 'data-territorio': t.id,
        style: 'cursor:move' });
      var rot = el('text', { x: cx, y: cy, 'text-anchor': 'middle',
        fill: '#f0e9fb', 'font-size': 17, 'font-weight': 'bold',
        'pointer-events': 'none',
        style: 'paint-order:stroke;stroke:rgba(0,0,0,.65);stroke-width:3px' });
      rot.textContent = nome;
      var grupo = el('g', { 'data-territorio-grupo': t.id,
        transform: 'translate(' + dx + ' ' + dy + ')' });
      grupo.appendChild(forma); grupo.appendChild(rot);
      territorios.appendChild(grupo);

      function salvar() {
        salvos[t.id] = { dx: dx, dy: dy, nome: nome };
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

  // Insere "Medida φ — Mar Morto → bolinha" logo embaixo do item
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
      lab.title = 'Linha e círculo de medida: Mar Morto → bolinha ' +
        'vermelha (cratera), visíveis ao ampliar as Novas Terras φ';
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
        document.createTextNode('Medida φ — Mar Morto → bolinha'));
      rotulo.parentElement.insertBefore(lab, rotulo.nextSibling);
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
    // sempre centrado.
    if (svg) svg.setAttribute('viewBox', ligada ? VIEWBOX_AMPLIADO : VIEWBOX_ORIGINAL);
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
      [['novasTerrasMedida', 'Medida Mar Morto → bolinha'],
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
      if (pronto || tentativas >= 20) clearInterval(relogio);
      aplicarEstado();
    }, 500);
    window.addEventListener('load', function () {
      moverControles();
      inserirToggleMedida();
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
        }, 300);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else { iniciar(); }

  window.AtlasNovasTerras = { PHI: PHI, R_ATLAS: R, R_NOVAS_TERRAS: R_FORA,
    CENTRO_ATLAS: [CX, CY], CENTRO_NOVAS_TERRAS: [OX, OY] };
})();
