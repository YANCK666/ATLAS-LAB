/* Camada Atmosfera — tempo real (Open-Meteo, sem chave)
   Limpa e suave: grade de pontos lat/lon, cor = temperatura
   (frio azul -> quente âmbar), seta = vento. Não altera a
   camada debaixo nem bandeiras: só acrescenta um <g> ao mapa. */
(function () {
  'use strict';
  var CX = 400, CY = 400, R = 372;
  var LATS = [60, 30, 0, -30, -60];
  var LONS = [-180, -150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
  var on = false, cache = null, cacheAt = 0, layer = null;

  function proj(lat, lon) {
    var r = (90 - lat) / 180 * R, a = lon * Math.PI / 180;
    return [CX + r * Math.sin(a), CY - r * Math.cos(a)];
  }
  function corTemp(t) {
    var stops = [[-20, [90, 167, 255]], [0, [98, 199, 217]], [15, [127, 216, 164]], [25, [255, 210, 127]], [35, [255, 143, 107]]];
    if (t <= stops[0][0]) return 'rgb(' + stops[0][1].join(',') + ')';
    for (var i = 1; i < stops.length; i++) {
      if (t <= stops[i][0]) {
        var a = stops[i - 1], b = stops[i], f = (t - a[0]) / (b[0] - a[0]);
        return 'rgb(' + a[1].map(function (v, k) { return Math.round(v + (b[1][k] - v) * f); }).join(',') + ')';
      }
    }
    return 'rgb(' + stops[stops.length - 1][1].join(',') + ')';
  }
  function el(tag, attrs) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  var btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'btnAtmosfera'; btn.setAttribute('aria-pressed', 'false');
  btn.textContent = '◒ Atmosfera';
  btn.title = 'Atmosfera tempo real — vento, temperatura e pressão (Open-Meteo)';
  btn.style.cssText = 'position:fixed;left:14px;bottom:52px;z-index:9999;padding:8px 14px;border-radius:999px;border:1px solid rgba(216,178,90,.55);background:rgba(10,18,28,.82);color:#e8dcc0;font:600 13px system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(4px)';
  var card = document.createElement('div');
  card.id = 'cartaoAtmosfera'; card.style.display = 'none';
  card.style.cssText += ';position:fixed;left:14px;bottom:96px;z-index:9999;width:262px;padding:12px 14px;border-radius:14px;border:1px solid rgba(216,178,90,.35);background:rgba(8,15,24,.88);color:#eaf2f8;font:13px/1.45 system-ui,sans-serif;backdrop-filter:blur(5px)';
  document.body.appendChild(card); document.body.appendChild(btn);

  function cartao(html) { card.innerHTML = html; card.style.display = on ? 'block' : 'none'; }
  function legenda() {
    return '<div style="height:7px;border-radius:99px;margin:8px 0 3px;background:linear-gradient(90deg,#5aa7ff,#62c7d9,#7fd8a4,#ffd27f,#ff8f6b)"></div>' +
      '<div style="display:flex;justify-content:space-between;font-size:11px;opacity:.8"><span>frio −20°</span><span>quente 35°</span></div>';
  }
  function resumo(dados, quando) {
    var ts = dados.map(function (d) { return d.t; }), ps = dados.map(function (d) { return d.p; });
    var media = function (a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; };
    cartao('<b style="font-size:15px">◒ Atmosfera · tempo real</b>' + legenda() +
      '<div>Média da grade: <b>' + media(ts).toFixed(1).replace('.', ',') + ' °C</b> · pressão <b>' + Math.round(media(ps)) + ' hPa</b></div>' +
      '<div style="opacity:.75;font-size:12px;margin-top:4px">Toque num ponto para detalhe.<br>Fonte: Open-Meteo · ' + quando + '</div>');
  }
  function detalhe(d, quando) {
    cartao('<b style="font-size:15px">◒ ' + d.lat + '°, ' + d.lon + '°</b>' + legenda() +
      '<div>Temperatura <b>' + d.t.toFixed(1).replace('.', ',') + ' °C</b> · pressão <b>' + Math.round(d.p) + ' hPa</b><br>' +
      'Vento <b>' + Math.round(d.v) + ' km/h</b> de ' + Math.round(d.dir) + '°</div>' +
      '<div style="opacity:.75;font-size:12px;margin-top:4px">Fonte: Open-Meteo · ' + quando + '</div>');
  }

  function desenhar(dados, quando) {
    var mapa = document.getElementById('wholeMap');
    if (!mapa) return;
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    layer = el('g', { id: 'camadaAtmosfera', 'pointer-events': 'none' });
    dados.forEach(function (d) {
      var p = proj(d.lat, d.lon), cor = corTemp(d.t), a = d.lon * Math.PI / 180;
      var halo = el('circle', { cx: p[0], cy: p[1], r: 30, fill: cor, opacity: 0.16, 'pointer-events': 'all', style: 'cursor:pointer' });
      halo.addEventListener('click', function () { detalhe(d, quando); });
      layer.appendChild(halo);
      layer.appendChild(el('circle', { cx: p[0], cy: p[1], r: 3, fill: cor, opacity: 0.9 }));
      var rumo = (d.dir + 180) * Math.PI / 180;
      var leste = [Math.cos(a), Math.sin(a)], norte = [-Math.sin(a), Math.cos(a)];
      var vx = leste[0] * Math.sin(rumo) + norte[0] * Math.cos(rumo);
      var vy = leste[1] * Math.sin(rumo) + norte[1] * Math.cos(rumo);
      var comp = Math.min(26, 9 + d.v * 0.55);
      var x2 = p[0] + vx * comp, y2 = p[1] + vy * comp;
      layer.appendChild(el('line', { x1: p[0], y1: p[1], x2: x2, y2: y2, stroke: cor, 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.8 }));
      var px = -vy, py = vx;
      layer.appendChild(el('polygon', { points: x2 + ',' + y2 + ' ' + (x2 - vx * 7 + px * 3.4) + ',' + (y2 - vy * 7 + py * 3.4) + ' ' + (x2 - vx * 7 - px * 3.4) + ',' + (y2 - vy * 7 - py * 3.4), fill: cor, opacity: 0.85 }));
      var txt = el('text', { x: p[0], y: p[1] - 9, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: '#f2f8ff', opacity: 0.92, style: 'paint-order:stroke;stroke:rgba(4,10,18,.75);stroke-width:3px' });
      txt.textContent = Math.round(d.t) + '°';
      layer.appendChild(txt);
    });
    mapa.appendChild(layer);
    layer.style.display = on ? '' : 'none';
  }

  function buscar() {
    if (cache && Date.now() - cacheAt < 600000) { desenhar(cache.dados, cache.quando); resumo(cache.dados, cache.quando); return; }
    cartao('<b>◒ Atmosfera · tempo real</b><div style="opacity:.8">Buscando Open-Meteo…</div>');
    var pts = [];
    LATS.forEach(function (lat) { LONS.forEach(function (lon) { pts.push([lat, lon]); }); });
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + pts.map(function (p) { return p[0]; }).join(',') +
      '&longitude=' + pts.map(function (p) { return p[1]; }).join(',') +
      '&current=temperature_2m,pressure_msl,wind_speed_10m,wind_direction_10m&timezone=UTC';
    fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      var arr = Array.isArray(j) ? j : [j];
      var dados = arr.map(function (o, i) {
        return { lat: pts[i][0], lon: pts[i][1], t: o.current.temperature_2m, p: o.current.pressure_msl, v: o.current.wind_speed_10m, dir: o.current.wind_direction_10m };
      });
      var quando = new Date(arr[0].current.time + 'Z').toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      cache = { dados: dados, quando: quando }; cacheAt = Date.now();
      if (on) { desenhar(dados, quando); resumo(dados, quando); }
    }).catch(function () {
      if (on) cartao('<b>◒ Atmosfera · tempo real</b><div style="opacity:.8">Sem dados agora (Open-Meteo). Tente de novo em instantes.</div>');
    });
  }

  btn.addEventListener('click', function () {
    on = !on;
    btn.setAttribute('aria-pressed', String(on));
    btn.style.background = on ? 'rgba(38,84,74,.92)' : 'rgba(10,18,28,.82)';
    btn.style.color = on ? '#dff7ec' : '#e8dcc0';
    if (layer) layer.style.display = on ? '' : 'none';
    card.style.display = on ? 'block' : 'none';
    if (on) buscar();
  });
  setInterval(function () {
    if (on && cache && (!layer || !layer.parentNode)) desenhar(cache.dados, cache.quando);
  }, 2000);
  window.AtlasAtmosfera = { alternar: function () { btn.click(); }, ativa: function () { return on; } };
})();
