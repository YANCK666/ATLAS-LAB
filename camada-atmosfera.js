/* Camada Atmosfera tempo real (Open-Meteo, sem chave) — dentro do Atlas, em Camadas.
   Só cores: degradê contínuo e suave preenchendo o mapa inteiro, continente e oceano
   (o calor atravessa o oceano até o continente). Sem bolinhas, sem números fixos,
   sem slider próprio: segue o relógio/Máquina do Tempo. Mouse por cima mostra o grau
   interpolado daquele lugar (como a hora solar); clique abre a janelinha detalhada.
   Destique em Camadas remove camada, rótulos, hover e painel. Não altera o que está debaixo. */
(function () {
  'use strict';
  var CX = 400, CY = 400, R = 372;
  var LATS = [60, 30, 0, -30, -60];
  var LONS = [-180, -150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
  var on = false, cache = null, cacheAt = 0, layer = null, ultimos = null, abaAtual = 'clima';

  function corRGB(t) {
    var stops = [[-20, [90, 167, 255]], [0, [98, 199, 217]], [15, [127, 216, 164]], [25, [255, 210, 127]], [35, [255, 143, 107]]];
    if (t <= stops[0][0]) return stops[0][1];
    for (var i = 1; i < stops.length; i++) {
      if (t <= stops[i][0]) {
        var a = stops[i - 1], b = stops[i], f = (t - a[0]) / (b[0] - a[0]);
        return a[1].map(function (v, k) { return Math.round(v + (b[1][k] - v) * f); });
      }
    }
    return stops[stops.length - 1][1];
  }
  function el(tag, attrs) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function fmtNum(v, casas) { return isFinite(v) ? v.toFixed(casas == null ? 1 : casas).replace('.', ',') : '—'; }
  function rumo(dir) { return ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(((dir % 360) + 360) % 360 / 45) % 8]; }

  /* Interpolação suave (smoothstep) da grade lat/lon em qualquer lugar do mapa:
     o valor do hover/clique é o daquele ponto, não um número fixo de grade. */
  function campo(dados, lat, lon, valor) {
    var fy = Math.max(0, Math.min(LATS.length - 1.001, (LATS[0] - lat) / 30)), i = Math.floor(fy), ty = fy - i;
    var fx = (((lon + 180) % 360) + 360) % 360 / 30, j = Math.floor(fx) % LONS.length, j2 = (j + 1) % LONS.length, tx = fx - Math.floor(fx);
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    function v(ii, jj) { var d = dados[ii * LONS.length + jj]; var x = d ? valor(d) : NaN; return isFinite(x) ? x : 0; }
    return (v(i, j) * (1 - tx) + v(i, j2) * tx) * (1 - ty) + (v(i + 1, j) * (1 - tx) + v(i + 1, j2) * tx) * ty;
  }
  function pontoEm(dados, lat, lon) {
    var u = campo(dados, lat, lon, function (d) { return -d.v * Math.sin(d.dir * Math.PI / 180); });
    var w = campo(dados, lat, lon, function (d) { return -d.v * Math.cos(d.dir * Math.PI / 180); });
    return {
      lat: lat, lon: lon,
      t: campo(dados, lat, lon, function (d) { return d.t; }),
      chuva: Math.max(0, campo(dados, lat, lon, function (d) { return d.chuva; })),
      p: campo(dados, lat, lon, function (d) { return d.p; }),
      umidade: campo(dados, lat, lon, function (d) { return d.umidade; }),
      nuvens: campo(dados, lat, lon, function (d) { return d.nuvens; }),
      v: Math.sqrt(u * u + w * w),
      dir: (Math.atan2(-u, -w) * 180 / Math.PI + 360) % 360
    };
  }
  function latLonDeXY(x, y) {
    var dx = x - CX, dy = y - CY, dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > R) return null;
    return { lat: 90 - dist / R * 180, lon: Math.atan2(dx, -dy) * 180 / Math.PI };
  }

  /* Preenchimento do círculo inteiro: continente e oceano, degradê contínuo. */
  function preencherMapa(dados) {
    var S = 560, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
    var ctx = cv.getContext('2d'), img = ctx.createImageData(S, S);
    for (var y = 0; y < S; y++) {
      for (var x = 0; x < S; x++) {
        var ll = latLonDeXY(CX - R + (x + 0.5) * 2 * R / S, CY - R + (y + 0.5) * 2 * R / S);
        if (!ll) continue;
        var rgb = corRGB(campo(dados, ll.lat, ll.lon, function (d) { return d.t; })), k = (y * S + x) * 4;
        img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    var suave = document.createElement('canvas'); suave.width = S; suave.height = S;
    var sctx = suave.getContext('2d');
    try { sctx.filter = 'blur(6px)'; } catch (e) {}
    sctx.drawImage(cv, -8, -8, S + 16, S + 16);
    return suave.toDataURL();
  }

  /* Painel detalhado e hover dentro do mapa (visíveis também no Explorar/tela cheia). */
  var card = document.createElement('div');
  card.id = 'cartaoAtmosfera';
  card.style.cssText = 'display:none;position:absolute;left:12px;bottom:12px;z-index:9999;width:264px;max-width:calc(100% - 24px);max-height:66%;overflow:auto;padding:12px 14px;border-radius:14px;border:1px solid rgba(216,178,90,.45);background:rgba(8,15,24,.9);color:#eaf2fb;font:13px/1.45 system-ui,sans-serif;backdrop-filter:blur(5px)';
  var tip = document.createElement('div');
  tip.id = 'hoverAtmosfera';
  tip.style.cssText = 'display:none;position:absolute;z-index:10000;pointer-events:none;max-width:250px;padding:9px 11px;border-radius:11px;border:1px solid rgba(216,178,90,.45);background:rgba(8,15,24,.92);color:#eaf2fb;font:12px/1.4 system-ui,sans-serif';
  function mapaWrap() { return document.querySelector('.mapwrap') || document.body; }
  function garantirPainel() {
    var w = mapaWrap();
    if (card.parentNode !== w) w.appendChild(card);
    if (tip.parentNode !== w) w.appendChild(tip);
  }
  function cartao(html) { garantirPainel(); card.innerHTML = html; card.style.display = on ? 'block' : 'none'; }
  function legenda() {
    return '<div style="height:7px;border-radius:99px;margin:8px 0 3px;background:linear-gradient(90deg,#5aa7ff,#62c7d9,#7fd8a4,#ffd27f,#ff8f6b)"></div>' +
      '<div style="display:flex;justify-content:space-between;font-size:11px;opacity:.8"><span>frio −20°</span><span>quente 35°+</span></div>';
  }

  function resumo(dados, quando) {
    var grade = dados.slice(0, LATS.length * LONS.length);
    var media = function (f) { return grade.reduce(function (s, d) { return s + f(d); }, 0) / grade.length; };
    var extra = '';
    if (cache && cache.horas) {
      var mt = cache.series[cache.series.length - 1].temperature_2m, pico = -99, ip = cache.frame, chega = -1;
      for (var k = cache.frame; k < mt.length; k++) { if (mt[k] > pico) { pico = mt[k]; ip = k; } if (chega < 0 && mt[k] >= 30) chega = k; }
      var fmt = function (i) { return new Date(cache.horas[i] + 'Z').toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };
      extra = '<div style="margin-top:8px"><b>Segue o relógio / Máquina do Tempo</b> · frame ' + quando +
        (cache.foraJanela ? '<br><span style="opacity:.85">Relógio fora da janela Open-Meteo (−1 dia a +3 dias): mostrando o frame mais próximo.</span>' : '') +
        '<br><span style="opacity:.85">Minas (ref.): pico ' + pico.toFixed(0) + '° em ' + fmt(ip) +
        (chega >= 0 ? ' · calor ≥30° chega ' + fmt(chega) : ' · sem ≥30° no período') + '</span></div>';
    }
    cartao('<b style="font-size:15px">🌦 Previsão do tempo</b>' + legenda() + extra +
      '<div style="margin-top:6px">Média da grade: <b>' + fmtNum(media(function (d) { return d.t; })) + ' °C</b> · pressão <b>' + Math.round(media(function (d) { return d.p; })) + ' hPa</b></div>' +
      '<div>Chuva média <b>' + fmtNum(media(function (d) { return d.chuva; })) + ' mm</b> · umidade <b>' + Math.round(media(function (d) { return d.umidade; })) + '%</b> · nuvens <b>' + Math.round(media(function (d) { return d.nuvens; })) + '%</b></div>' +
      '<div style="opacity:.85;font-size:12px;margin-top:6px">Como ler: cada pixel do mapa inteiro, continente e oceano, colorido pelo calor daquele lugar (sol quente ou não) em degradê contínuo — o calor atravessa o oceano até o continente. Linhas contínuas = fluxo do vento, como rio: mostram para onde vai e onde muda de caminho; fluxo frio azul, fluxo quente laranja, cortando na fronteira entre eles. A camada é um pouco transparente para ver o mapa embaixo. Passe o mouse para ver o grau daquele lugar; clique para a janelinha detalhada. Volte/avance o relógio e a atmosfera acompanha.</div>' +
      '<div style="opacity:.8;font-size:12px;margin-top:6px">Fonte: Open-Meteo · ' + quando + '</div>');
  }
  function resumoAbas(dados, quando) { /* subabas: clima, ventos, nível/volume, chuva, pressão, umidade, nuvens, fonte */     var grade = dados.slice(0, LATS.length * LONS.length);     var media = function (f) { return grade.reduce(function (s, d) { return s + f(d); }, 0) / grade.length; };     var extremo = function (f, maior) { return grade.reduce(function (m, d) { return maior ? Math.max(m, f(d)) : Math.min(m, f(d)); }, maior ? -Infinity : Infinity); };     var abas = [['clima', 'Clima'], ['ventos', 'Ventos'], ['nivel', 'Nível/Volume'], ['chuva', 'Chuva'], ['pressao', 'Pressão'], ['umidade', 'Umidade'], ['nuvens', 'Nuvens'], ['fonte', 'Fonte']];     var botoes = '<div style="display:flex;flex-wrap:wrap;gap:4px;margin:8px 0">' + abas.map(function (a) { return '<button type="button" data-aba-atmosfera="' + a[0] + '" style="cursor:pointer;border-radius:99px;padding:3px 9px;border:1px solid rgba(216,178,90,.5);background:' + (abaAtual === a[0] ? 'rgba(216,178,90,.35)' : 'transparent') + ';color:inherit;font:12px system-ui,sans-serif">' + a[1] + '</button>'; }).join('') + '</div>';     var corpo = '';     if (abaAtual === 'ventos') { var u = media(function (d) { return -d.v * Math.sin(d.dir * Math.PI / 180); }), w = media(function (d) { return -d.v * Math.cos(d.dir * Math.PI / 180); }); corpo = '<div>Vento médio <b>' + Math.round(media(function (d) { return d.v; })) + ' km/h</b> · máximo <b>' + Math.round(extremo(function (d) { return d.v; }, true)) + ' km/h</b> · predominante de <b>' + rumo((Math.atan2(-u, -w) * 180 / Math.PI + 360) % 360) + '</b></div><div style="opacity:.85;font-size:12px;margin-top:6px">Tracejadinhos micro com rastro atrás: fluxo contínuo do vento, como rio, para onde vai e onde muda de caminho. Fluxo frio azul, quente laranja, cortando na fronteira. Número no hover/clique.</div>'; }     else if (abaAtual === 'nivel') { corpo = '<div>Nível (pressão ao nível do mar) médio <b>' + Math.round(media(function (d) { return d.p; })) + ' hPa</b> (' + Math.round(extremo(function (d) { return d.p; }, false)) + '–' + Math.round(extremo(function (d) { return d.p; }, true)) + ')</div><div>Volume de nuvens <b>' + Math.round(media(function (d) { return d.nuvens; })) + '%</b> · umidade <b>' + Math.round(media(function (d) { return d.umidade; })) + '%</b></div><div style="opacity:.85;font-size:12px;margin-top:6px">Pressão baixa: chuva/vento; alta: tempo firme. Clique num lugar para o nível/volume dali.</div>'; }     else if (abaAtual === 'chuva') { corpo = '<div>Chuva média <b>' + fmtNum(media(function (d) { return d.chuva; })) + ' mm</b> · máximo <b>' + fmtNum(extremo(function (d) { return d.chuva; }, true)) + ' mm</b></div><div style="opacity:.85;font-size:12px;margin-top:6px">Na hora do frame do relógio; hover/clique mostra a chuva daquele lugar.</div>'; }     else if (abaAtual === 'pressao') { corpo = '<div>Pressão média <b>' + Math.round(media(function (d) { return d.p; })) + ' hPa</b> · mínima <b>' + Math.round(extremo(function (d) { return d.p; }, false)) + '</b> · máxima <b>' + Math.round(extremo(function (d) { return d.p; }, true)) + ' hPa</b></div>'; }     else if (abaAtual === 'umidade') { corpo = '<div>Umidade média <b>' + Math.round(media(function (d) { return d.umidade; })) + '%</b> (' + Math.round(extremo(function (d) { return d.umidade; }, false)) + '%–' + Math.round(extremo(function (d) { return d.umidade; }, true)) + '%)</div>'; }     else if (abaAtual === 'nuvens') { corpo = '<div>Nuvens (cobertura) média <b>' + Math.round(media(function (d) { return d.nuvens; })) + '%</b> (' + Math.round(extremo(function (d) { return d.nuvens; }, false)) + '%–' + Math.round(extremo(function (d) { return d.nuvens; }, true)) + '%)</div>'; }     else if (abaAtual === 'fonte') { corpo = '<div>Fonte: <b>Open-Meteo</b> (tempo real, sem chave), grade lat/lon interpolada em cada pixel.</div><div style="margin-top:4px">Janela −1 dia a +3 dias, frame de hora em hora pelo relógio/Máquina do Tempo; fora da janela, frame mais próximo com aviso.</div><div style="margin-top:4px">Infos: temperatura, vento, chuva, pressão, umidade, nuvens.</div>'; }     else { var minas = ''; if (cache && cache.horas) { var mt = cache.series[cache.series.length - 1].temperature_2m, pico = -99, ip = cache.frame, chega = -1; for (var k = cache.frame; k < mt.length; k++) { if (mt[k] > pico) { pico = mt[k]; ip = k; } if (chega < 0 && mt[k] >= 30) chega = k; } var fmt = function (i) { return new Date(cache.horas[i] + 'Z').toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }; minas = '<div style="opacity:.85">Minas (ref.): pico ' + pico.toFixed(0) + '° em ' + fmt(ip) + (chega >= 0 ? ' · calor ≥30° chega ' + fmt(chega) : ' · sem ≥30° no período') + '</div>'; } corpo = '<div>Temperatura média <b>' + fmtNum(media(function (d) { return d.t; })) + ' °C</b> (' + fmtNum(extremo(function (d) { return d.t; }, false), 0) + '° a ' + fmtNum(extremo(function (d) { return d.t; }, true), 0) + '°)</div>' + minas + '<div style="opacity:.85;font-size:12px;margin-top:6px">Cada pixel do mapa inteiro, continente e oceano, pelo calor daquele lugar (sol quente ou não), degradê contínuo um pouco transparente. Sem bolinhas/números fixos: hover = grau do lugar, clique = detalhe.</div>'; }     cartao('<b style="font-size:15px">🌦 Previsão do tempo</b> <span style="opacity:.8;font-size:12px">· Atmosfera</span>' + legenda() + botoes + corpo + '<div style="margin-top:8px"><b>Segue o relógio / Máquina do Tempo</b> · frame ' + quando + (cache && cache.foraJanela ? '<br><span style="opacity:.85">Fora da janela Open-Meteo (−1 a +3 dias): frame mais próximo.</span>' : '') + '</div><div style="opacity:.8;font-size:12px;margin-top:6px">Fonte: Open-Meteo · ' + quando + '</div>');     card.querySelectorAll('[data-aba-atmosfera]').forEach(function (b) { b.onclick = function () { abaAtual = b.getAttribute('data-aba-atmosfera'); if (ultimos) resumoAbas(ultimos.dados, ultimos.quando); }; });   }   function detalhe(d, quando) {
    cartao('<b style="font-size:15px">🌦 ' + fmtNum(Math.abs(d.lat)) + '° ' + (d.lat >= 0 ? 'N' : 'S') + ', ' + fmtNum(Math.abs(d.lon)) + '° ' + (d.lon >= 0 ? 'L' : 'O') + '</b>' + legenda() +
      '<div>Temperatura <b>' + fmtNum(d.t) + ' °C</b> · pressão <b>' + Math.round(d.p) + ' hPa</b></div>' +
      '<div>Vento <b>' + Math.round(d.v) + ' km/h</b> de ' + rumo(d.dir) + ' (' + Math.round(d.dir) + '°) · chuva <b>' + fmtNum(d.chuva) + ' mm</b></div>' +
      '<div>Umidade <b>' + Math.round(d.umidade) + '%</b> · nuvens <b>' + Math.round(d.nuvens) + '%</b></div>' +
      '<div style="opacity:.8;font-size:12px;margin-top:4px">Valor interpolado da grade Open-Meteo naquele lugar · frame do relógio: ' + quando + '</div>' +
      '<button type="button" id="atmosferaResumo" style="margin-top:8px;cursor:pointer">← Resumo da atmosfera</button>');
    var b = document.getElementById('atmosferaResumo');
    if (b) b.onclick = function () { if (ultimos) resumoAbas(ultimos.dados, ultimos.quando); };
  }

  function desenhar(dados, quando) {
    ultimos = { dados: dados, quando: quando };
    var svg = document.getElementById('wholeMap');
    if (!svg || !on) return;
    var antigo = document.getElementById('camadaAtmosfera');
    if (antigo) antigo.remove();
    layer = el('g', { id: 'camadaAtmosfera' });
    var fundo = el('image', { x: CX - R, y: CY - R, width: 2 * R, height: 2 * R, opacity: 0.48, preserveAspectRatio: 'none', style: 'cursor:pointer' });
    fundo.setAttribute('href', preencherMapa(dados));
    layer.appendChild(fundo);
    /* Fecha no círculo/diâmetro do mapa, igual às fronteiras/divisas: nada vaza da borda. */     var defs = el('defs', {}), clip = el('clipPath', { id: 'clipAtmosfera' });     clip.appendChild(el('circle', { cx: CX, cy: CY, r: R }));     defs.appendChild(clip); layer.appendChild(defs);     layer.setAttribute('clip-path', 'url(#clipAtmosfera)');     /* Fluxo do vento como rio/fronteira: linhas contínuas seguindo o campo interpolado,        mostrando para onde vai e onde muda de caminho. Cada trecho é colorido pela        temperatura daquele lugar: fluxo frio azul, fluxo quente laranja — onde um        corta o outro, a fronteira entre os fluxos aparece na mudança de cor. */     function ventoEm(lat, lon) {       return {         leste: campo(dados, lat, lon, function (d) { return -d.v * Math.sin(d.dir * Math.PI / 180); }),         norte: campo(dados, lat, lon, function (d) { return -d.v * Math.cos(d.dir * Math.PI / 180); })       };     }     function xyDe(lat, lon) {       var r = (90 - lat) / 180 * R, a = lon * Math.PI / 180;       return [CX + r * Math.sin(a), CY - r * Math.cos(a)];     }     for (var slat = -60; slat <= 60; slat += 15) {       for (var slon = -180; slon < 180; slon += 15) {         var lat = slat, lon = slon, anterior = xyDe(lat, lon);         for (var passo = 0; passo < 30; passo++) {           var vento = ventoEm(lat, lon), vel = Math.sqrt(vento.leste * vento.leste + vento.norte * vento.norte);           if (!isFinite(vel) || vel < 0.5) break;           var avanco = 1.1 + Math.min(1.6, vel * 0.05);           lat += vento.norte / vel * avanco;           lon += vento.leste / vel * avanco / Math.max(0.35, Math.cos(lat * Math.PI / 180));           if (lat > 84 || lat < -84) break;           lon = ((lon + 540) % 360) - 180;           var atual = xyDe(lat, lon);           var rgb = corRGB(campo(dados, lat, lon, function (d) { return d.t; }));           /* tracejadinho micro com rastro atrás, dentro da cor, sem poluir */           if (passo % 2 === 0) layer.appendChild(el('line', { x1: anterior[0], y1: anterior[1], x2: atual[0], y2: atual[1], stroke: 'rgb(' + rgb.join(',') + ')', 'stroke-width': 1.4, 'stroke-linecap': 'round', opacity: 0.75, 'pointer-events': 'none' }));           if (passo === 29) { /* pontinha micro só no fim do rastro, indicando o sentido */             var dx = atual[0] - anterior[0], dy = atual[1] - anterior[1], dl = Math.sqrt(dx * dx + dy * dy) || 1;             dx /= dl; dy /= dl;             layer.appendChild(el('polygon', { points: atual[0] + ',' + atual[1] + ' ' + (atual[0] - dx * 3.5 - dy * 1.6) + ',' + (atual[1] - dy * 3.5 + dx * 1.6) + ' ' + (atual[0] - dx * 3.5 + dy * 1.6) + ',' + (atual[1] - dy * 3.5 - dx * 1.6), fill: 'rgb(' + rgb.join(',') + ')', opacity: 0.95, 'pointer-events': 'none' }));           }           anterior = atual;         }       }     }     svg.appendChild(layer);
    function lugarDoEvento(ev) {
      var r = fundo.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      return latLonDeXY(CX - R + (ev.clientX - r.left) / r.width * 2 * R, CY - R + (ev.clientY - r.top) / r.height * 2 * R);
    }
    fundo.addEventListener('pointermove', function (ev) {
      var ll = lugarDoEvento(ev);
      if (!ll || !on) { tip.style.display = 'none'; return; }
      var d = pontoEm(dados, ll.lat, ll.lon);
      garantirPainel();
      tip.innerHTML = '🌦 <b>' + fmtNum(d.t) + ' °C</b> · vento <b>' + Math.round(d.v) + ' km/h</b> ' + rumo(d.dir) +
        '<br><span style="opacity:.85">' + fmtNum(Math.abs(d.lat)) + '° ' + (d.lat >= 0 ? 'N' : 'S') + ', ' + fmtNum(Math.abs(d.lon)) + '° ' + (d.lon >= 0 ? 'L' : 'O') +
        ' · chuva ' + fmtNum(d.chuva) + ' mm · ' + Math.round(d.p) + ' hPa<br>' + quando + ' · clique para detalhar</span>';
      var w = mapaWrap().getBoundingClientRect();
      tip.style.left = Math.max(8, Math.min(w.width - 260, ev.clientX - w.left + 14)) + 'px';
      tip.style.top = Math.max(8, ev.clientY - w.top + 14) + 'px';
      tip.style.display = 'block';
    });
    fundo.addEventListener('pointerleave', function () { tip.style.display = 'none'; });
    fundo.addEventListener('click', function (ev) {
      var ll = lugarDoEvento(ev);
      if (ll && on) detalhe(pontoEm(dados, ll.lat, ll.lon), quando);
    });
  }
  /* Clique em captura: outras camadas do Atlas (céu/países) não roubam a janelinha. */   if (!window._atmosferaClique) { window._atmosferaClique = true; window.addEventListener('click', function (ev) { if (!on || !ultimos) return; if (ev.target.closest && ev.target.closest('button,input,label,select,a,#cartaoAtmosfera')) return; var fundo = document.querySelector('#camadaAtmosfera image'); if (!fundo) return; var r = fundo.getBoundingClientRect(); if (!r.width) return; var ll = latLonDeXY(CX - R + (ev.clientX - r.left) / r.width * 2 * R, CY - R + (ev.clientY - r.top) / r.height * 2 * R); if (ll) detalhe(pontoEm(ultimos.dados, ll.lat, ll.lon), ultimos.quando); }, true); }   function removerCamada() {
    var antigo = document.getElementById('camadaAtmosfera');
    if (antigo) antigo.remove();
    layer = null;
    tip.style.display = 'none';
    card.style.display = 'none';
  }

  function dadosFrame(f) {
    return cache.dados.map(function (d, i) {
      var s = cache.series[i];
      if (!s || !s.temperature_2m) return d;
      return Object.assign({}, d, {
        t: s.temperature_2m[f], chuva: s.precipitation[f], v: s.wind_speed_10m[f], dir: s.wind_direction_10m[f],
        p: s.pressure_msl ? s.pressure_msl[f] : d.p,
        umidade: s.relative_humidity_2m ? s.relative_humidity_2m[f] : d.umidade,
        nuvens: s.cloud_cover ? s.cloud_cover[f] : d.nuvens
      });
    });
  }
  function quandoFrame(f) {
    return new Date(cache.horas[f] + 'Z').toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
  function mostrarFrame(f) { cache.frame = f; desenhar(dadosFrame(f), quandoFrame(f)); resumoAbas(dadosFrame(f), quandoFrame(f)); }
  function relogioData() {
    try {
      if (window.AtlasTemporalClock && window.AtlasTemporalClock.date) {
        var d = window.AtlasTemporalClock.date();
        if (d && isFinite(d)) return d;
      }
    } catch (e) {}
    return new Date();
  }
  function frameDoRelogio() {
    var alvo = relogioData(), melhor = 0, dif = Infinity;
    cache.horas.forEach(function (t, i) { var dd = Math.abs(new Date(t + 'Z') - alvo); if (dd < dif) { dif = dd; melhor = i; } });
    cache.foraJanela = alvo < new Date(cache.horas[0] + 'Z') || alvo > new Date(cache.horas[cache.horas.length - 1] + 'Z');
    return melhor;
  }
  function sincronizarRelogio() {
    if (!on || !cache || !cache.horas) return;
    var foraAntes = !!cache.foraJanela, f = frameDoRelogio();
    if (f !== cache.frame || !!cache.foraJanela !== foraAntes) mostrarFrame(f);
  }

  function buscar() {
    if (cache && Date.now() - cacheAt < 10 * 60 * 1000) { mostrarFrame(frameDoRelogio()); return; }
    cartao('<b style="font-size:15px">🌦 Previsão do tempo</b><div style="margin-top:6px">Buscando previsão no Open-Meteo…</div>');
    var pts = [];
    LATS.forEach(function (lat) { LONS.forEach(function (lon) { pts.push([lat, lon]); }); });
    pts.push([-19.92, -43.94]); /* Minas, referência do resumo */
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + pts.map(function (p) { return p[0]; }).join(',') +
      '&longitude=' + pts.map(function (p) { return p[1]; }).join(',') +
      '&current=temperature_2m,relative_humidity_2m,pressure_msl,cloud_cover,wind_speed_10m,wind_direction_10m,precipitation' +
      '&hourly=temperature_2m,precipitation,wind_speed_10m,wind_direction_10m,pressure_msl,relative_humidity_2m,cloud_cover' +
      '&past_days=1&forecast_days=3&timezone=UTC';
    fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      var lista = Array.isArray(j) ? j : [j];
      var dados = lista.map(function (loc, i) {
        var c = loc.current || {};
        return { lat: pts[i][0], lon: pts[i][1], t: c.temperature_2m, umidade: c.relative_humidity_2m, p: c.pressure_msl, nuvens: c.cloud_cover, v: c.wind_speed_10m, dir: c.wind_direction_10m, chuva: c.precipitation || 0 };
      });
      cache = { dados: dados, horas: lista[0].hourly.time, series: lista.map(function (loc) { return loc.hourly; }), frame: 0, foraJanela: false };
      cacheAt = Date.now();
      if (on) mostrarFrame(frameDoRelogio());
    }).catch(function () {
      if (on) cartao('<b style="font-size:15px">🌦 Previsão do tempo</b><div style="margin-top:6px">Não consegui buscar o Open-Meteo agora. Destique e tique de novo em Camadas para tentar outra vez.</div>');
    });
  }

  /* Opção dentro de Camadas (parte terrestre, perto de bandeiras/divisas), não fora do Atlas. */
  function sincronizarCaixas() {
    document.querySelectorAll('.atmosfera-tempo-real input[type="checkbox"]').forEach(function (c) { c.checked = on; });
  }
  function ligar(v) {
    on = !!v;
    sincronizarCaixas();
    if (!on) { removerCamada(); return; }
    garantirPainel();
    buscar();
  }
  function inserirOpcao(container, id) {
    if (!container || document.getElementById(id)) return;
    var rotulo = document.createElement('label');
    rotulo.id = id;
    rotulo.className = 'atmosfera-tempo-real';
    rotulo.title = 'Previsão do tempo real (Open-Meteo): só cores no mapa inteiro, seguindo o relógio/Máquina do Tempo';
    rotulo.style.cssText = 'display:flex;gap:6px;align-items:center;cursor:pointer';
    var caixa = document.createElement('input');
    caixa.type = 'checkbox'; caixa.checked = on;
    caixa.addEventListener('change', function () { ligar(caixa.checked); });
    rotulo.appendChild(caixa);
    rotulo.appendChild(document.createTextNode('🌦 Previsão do tempo'));
    var ancora = null;
    container.querySelectorAll('label').forEach(function (l) {
      if (/Neve · modelo/.test(l.textContent)) ancora = l; else if (!ancora && /bandeira|divisa|fronteira/i.test(l.textContent)) ancora = l;
    });
    if (ancora && ancora.parentNode) {
      if (ancora.className) rotulo.className += ' ' + ancora.className;
      var secao = document.createElement('div'); secao.textContent = 'Atmosfera'; secao.style.cssText = 'font-weight:700;margin-top:8px;opacity:.9' + (ancora && /Neve · modelo/.test(ancora.textContent) ? ';display:none' : ''); ancora.parentNode.insertBefore(secao, ancora.nextSibling); ancora.parentNode.insertBefore(rotulo, secao.nextSibling);
    } else {
      var secao = document.createElement('div'); secao.textContent = 'Atmosfera'; secao.style.cssText = 'font-weight:700;margin-top:8px;opacity:.9' + (ancora && /Neve · modelo/.test(ancora.textContent) ? ';display:none' : ''); container.appendChild(secao); container.appendChild(rotulo);
    }
  }
  function inserirNaCategoriaAtmosfera() { /* Camadas > Atmosfera: logo após os itens modelo */     if (document.getElementById('opcaoAtmosferaCategoria')) return;     var ancora = null;     document.querySelectorAll('label').forEach(function (l) { if (/Neve · modelo/.test(l.textContent)) ancora = l; });     if (!ancora || !ancora.parentNode) return;     var rotulo = document.createElement('label');     rotulo.id = 'opcaoAtmosferaCategoria'; rotulo.className = 'atmosfera-tempo-real' + (ancora.className ? ' ' + ancora.className : '');     rotulo.title = 'Previsão do tempo real (Open-Meteo): só cores no mapa inteiro, seguindo o relógio/Máquina do Tempo';     rotulo.style.cssText = 'display:flex;gap:6px;align-items:center;cursor:pointer';     var caixa = document.createElement('input'); caixa.type = 'checkbox'; caixa.checked = on;     caixa.addEventListener('change', function () { ligar(caixa.checked); });     rotulo.appendChild(caixa); rotulo.appendChild(document.createTextNode('🌦 Previsão do tempo'));     ancora.parentNode.insertBefore(rotulo, ancora.nextSibling);   }   function garantirOpcoes() {
    inserirOpcao(document.getElementById('layerControls'), 'opcaoAtmosferaCamadas');
    inserirOpcao(document.getElementById('atlasLayerMirror'), 'opcaoAtmosferaEspelho'); inserirNaCategoriaAtmosfera();
    garantirPainel();
    sincronizarCaixas();
  }
  garantirOpcoes();
  setInterval(garantirOpcoes, 1000);
  setInterval(sincronizarRelogio, 400); /* fundo: voltar/avançar o relógio move o frame da atmosfera */
  if (window.AtlasTime && window.AtlasTime.subscribe) window.AtlasTime.subscribe(function () { sincronizarRelogio(); });
  window.AtlasAtmosfera = {
    toggle: function () { ligar(!on); },
    ligada: function () { return on; },
    frame: function () { return cache ? cache.frame : null; },
    quando: function () { return cache && cache.horas ? quandoFrame(cache.frame) : null; },
    sincronizar: sincronizarRelogio
  };
})();
