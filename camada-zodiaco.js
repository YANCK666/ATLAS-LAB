/* Pacote Zodíaco — camada separada (etapa 1, 2027-01-01).
   Não mexe no núcleo do Atlas: injeta painel no modo Zodíaco e um grupo SVG
   próprio dentro de #skyGroup. Atlas centrado/intocado, sem textos no mapa
   (só arte esquemática, glifos, destaques e ligações).
   Projeto: atlas-phi/projeto-zodiaco.md */
(function () {
  "use strict";
  if (window.AtlasZodiaco) return;
  var NS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };

  var SIGNS = ["Áries", "Touro", "Gêmeos", "Câncer", "Leão", "Virgem", "Libra",
    "Escorpião", "Sagitário", "Capricórnio", "Aquário", "Peixes"];
  var SIGN_GLYPH = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
  var THEMES = ["iniciativa / impulsividade", "estabilidade / rigidez",
    "comunicação / dispersão", "cuidado / apego", "expressão / orgulho",
    "organização / crítica", "equilíbrio / indecisão", "transformação / controle",
    "exploração / excesso", "disciplina / rigidez", "inovação / distanciamento",
    "imaginação / evasão"];
  /* Estrelas nomeadas de cada constelação zodiacal (mesmas cadeias do núcleo). */
  var CHAINS = [
    ["Hamal", "Sheratan", "Mesarthim"],
    ["Alcyone", "Aldebaran", "Elnath"],
    ["Castor", "Pollux", "Alhena"],
    ["Asellus Borealis", "Asellus Australis", "Acubens"],
    ["Regulus", "Algieba", "Zosma", "Denebola"],
    ["Vindemiatrix", "Porrima", "Spica"],
    ["Zubenelgenubi", "Zubeneschamali"],
    ["Dschubba", "Antares", "Sargas", "Shaula"],
    ["Kaus Australis", "Kaus Media", "Kaus Borealis", "Nunki"],
    ["Algedi", "Dabih", "Deneb Algedi"],
    ["Sadalsuud", "Sadalmelik", "Skat"],
    ["Fumalsamakah", "Alrescha", "Eta Piscium"]
  ];
  /* Arte esquemática do bicho (caixa 100×100), ancorada nas estrelas reais.
     Etapa seguinte: arte detalhada no estilo Atlas. */
  var ART = [
    "M22 78 Q8 40 34 24 Q58 10 66 34 Q72 54 52 56 Q38 57 40 42 M66 34 Q84 44 80 78 M40 42 L46 82 L58 82 L52 56",
    "M14 22 Q34 44 50 44 Q66 44 86 22 M34 44 Q30 76 50 84 Q70 76 66 44 M42 62 h16",
    "M34 18 a8 8 0 1 1 .1 0 M66 18 a8 8 0 1 1 .1 0 M34 34 V74 M22 52 H46 M26 88 L34 74 L42 88 M66 34 V74 M54 52 H78 M58 88 L66 74 L74 88",
    "M50 46 a20 15 0 1 1 .1 0 M30 40 Q10 34 12 18 Q26 22 32 34 M70 40 Q90 34 88 18 Q74 22 68 34 M34 66 L20 82 M50 70 L46 88 M66 66 L80 82",
    "M38 44 a20 20 0 1 1 .1 0 M38 44 a11 11 0 1 1 .1 0 M54 58 Q82 66 84 40 Q85 24 72 22 M72 22 l4 -10 M72 22 l10 2",
    "M50 16 a8 8 0 1 1 .1 0 M50 32 V62 M34 46 Q50 56 66 46 M38 88 L50 62 L62 88 M74 30 q6 14 0 28 M74 30 q-8 6 -6 16 M74 44 q-9 2 -10 12",
    "M50 18 V66 M22 30 H78 M22 30 L12 52 M22 30 L32 52 M12 52 a10 6 0 0 0 20 0 M78 30 L68 52 M78 30 L88 52 M68 52 a10 6 0 0 0 20 0 M34 82 H66 M50 66 V82",
    "M24 82 Q20 52 44 46 Q66 41 72 58 M72 58 Q84 44 78 26 M78 26 l-12 -4 M78 26 l-2 -13 M30 82 l-8 8 M44 62 l-4 16 M58 58 l2 16",
    "M22 84 L78 22 M78 22 H58 M78 22 V42 M30 60 L46 76 M62 30 L76 44",
    "M30 24 Q16 40 28 52 Q40 62 52 54 L62 66 Q78 78 86 62 Q90 46 74 44 M62 66 Q70 84 56 90 M38 40 h.1",
    "M12 36 q10 -12 19 0 q10 12 19 0 q10 -12 19 0 q10 12 19 0 M12 58 q10 -12 19 0 q10 12 19 0 q10 -12 19 0 q10 12 19 0 M12 80 q10 -12 19 0 q10 12 19 0 q10 -12 19 0 q10 12 19 0",
    "M28 30 Q14 50 28 70 Q40 54 40 50 Q40 46 28 30 M28 50 H72 M72 30 Q86 50 72 70 Q60 54 60 50 Q60 46 72 30 M34 42 h.1 M66 58 h.1"
  ];
  /* Fios complementares (asterismo) onde faltava ligação própria.
     Só desenha com estrelas que existirem no céu desenhado (catálogo ou
     embutidas); cadeia parcial desenha só o trecho com pontos reais. */
  var EXTRA_CHAINS = [
    /* Homem Velho (Tupi-Guarani): cabeça Plêiades, joelho Alnilam. */
    ["Alcyone", "Aldebaran", "Betelgeuse", "Bellatrix", "Mintaka",
     "Alnilam", "Alnitak", "Saiph", "Rigel"],
    ["Betelgeuse", "Alnitak"], ["Bellatrix", "Mintaka"],
    /* Plêiades (aglomerado, sem fio próprio antes). */
    ["Electra", "Maia", "Alcyone", "Merope", "Taygeta", "Pleione", "Atlas"],
    /* V das Híades. */
    ["Ain", "Aldebaran", "Hyadum I", "Hyadum II"],
    /* Cruzeiro do Sul e Ursa Maior (referências do céu austral/boreal). */
    ["Gacrux", "Acrux"], ["Mimosa", "Imai"],
    ["Dubhe", "Merak", "Phecda", "Megrez", "Alioth", "Mizar", "Alkaid"],
    ["Megrez", "Dubhe"]
  ];
  var BODIES = [
    ["Sun", "Sol", "☉"], ["Moon", "Lua", "☽"], ["Mercury", "Mercúrio", "☿"],
    ["Venus", "Vênus", "♀"], ["Mars", "Marte", "♂"], ["Jupiter", "Júpiter", "♃"],
    ["Saturn", "Saturno", "♄"], ["Uranus", "Urano", "♅"],
    ["Neptune", "Netuno", "♆"], ["Pluto", "Plutão", "♇"]
  ];
  var TUPI = [
    ["Homem Velho", 12, 16, true], ["Potim (o Camarão)", 1, 16, false],
    ["Canoa", 2, 16, false], ["Veado", 3, 16, true],
    ["Beija-flor (Mainamy)", 4, 16, false], ["Jabuti", 5, 16, false],
    ["Ema", 6, 16, true], ["Siriema (Azim)", 7, 16, false],
    ["Colibri (Maino'i)", 8, 16, false], ["Anta do Norte", 9, 16, true],
    ["Arapuca", 10, 16, false], ["Queixada da Anta e Eixu", 11, 16, false]
  ];

  var state = {
    trad: "ocidental",
    arte: true,
    glifos: true,
    selected: new Set(),
    bodies: [],       /* {id,name,glyph,lon,house} */
    asc: null,
    signPts: []       /* centroide de cada constelação no mapa, ou null */
  };

  function norm(v) { return ((v % 360) + 360) % 360; }
  function fmt(v) { return v.toFixed(1).replace(".", ","); }

  function simulatedDate() {
    var y = parseInt(($("inputYear") || {}).value, 10);
    if (!Number.isFinite(y)) y = new Date().getFullYear();
    var m = (parseInt(($("inputMonth") || {}).value, 10) || 1) - 1;
    var d = parseInt(($("inputDay") || {}).value, 10) || 1;
    var h = parseFloat(($("timeSlider") || {}).value) || 0;
    var base = new Date(0);
    base.setFullYear(y, m, d);
    base.setHours(0, 0, 0, 0);
    var s = Math.round(h * 3600);
    base.setHours(Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, 0);
    return base;
  }

  function starPoint(name) {
    var el = document.querySelector('#stars circle[data-atlas-name="' + name + '"]');
    if (!el) return null;
    return { x: +el.getAttribute("cx"), y: +el.getAttribute("cy") };
  }
  function bodyPoint(name) {
    var el = name === "Sol" ? $("sun") : name === "Lua" ? $("moon")
      : document.querySelector('#planetLayer circle[data-atlas-name="' + name + '"]');
    if (!el || el.getAttribute("cx") === null) return null;
    return { x: +el.getAttribute("cx"), y: +el.getAttribute("cy") };
  }
  function ascPoint() {
    /* Interpola no arco da eclíptica já desenhado pelo núcleo (#revbSigns). */
    if (state.asc === null) return null;
    var arcs = document.querySelectorAll("#revbSigns polyline");
    var i = Math.floor(norm(state.asc) / 30);
    if (arcs.length === 12) {
      var pts = arcs[i].getAttribute("points").trim().split(/\s+/)
        .map(function (p) { var a = p.split(","); return { x: +a[0], y: +a[1] }; });
      var f = (norm(state.asc) % 30) / 30 * (pts.length - 1);
      var a = pts[Math.floor(f)], b = pts[Math.min(pts.length - 1, Math.ceil(f))];
      if (a && b) return { x: a.x + (b.x - a.x) * (f % 1), y: a.y + (b.y - a.y) * (f % 1) };
    }
    return state.signPts[i];
  }

  function compute(date) {
    var A = window.Astronomy;
    state.bodies = []; state.asc = null;
    if (!A) return;
    try {
      var lat = +($("observerLat") || {}).value || 0;
      var lon = +($("observerLon") || {}).value || 0;
      var time = A.MakeTime(date), rot = A.Rotation_ECT_EQD(time);
      var obs = new A.Observer(lat, lon, 0);
      var alt = function (l) {
        var e = A.EquatorFromVector(A.RotateVector(rot,
          A.VectorFromSphere(new A.Spherical(0, norm(l), 1), time)));
        return A.Horizon(date, obs, e.ra, e.dec);
      };
      for (var l = 0; l < 360; l++) {
        if (alt(l).altitude * alt(l + 1).altitude > 0) continue;
        var a = l, b = l + 1;
        for (var j = 0; j < 20; j++) {
          var m = (a + b) / 2;
          if (alt(a).altitude * alt(m).altitude <= 0) b = m; else a = m;
        }
        var v = (a + b) / 2;
        if (alt(v).azimuth < 180) { state.asc = v; break; }
      }
      BODIES.forEach(function (bd) {
        try {
          var elon = norm(A.Ecliptic(A.GeoVector(bd[0], date, true)).elon);
          state.bodies.push({
            id: "body:" + bd[0], name: bd[1], glyph: bd[2], lon: elon,
            house: state.asc === null ? null
              : Math.floor(norm(elon - state.asc) / 30) + 1
          });
        } catch (e) { /* corpo indisponível nesta data */ }
      });
    } catch (e) { /* motor indisponível: painel avisa */ }
  }

  /* ---------- SVG da camada ---------- */
  var gFios, gArt, gGlyph, gLink, gHi;
  function svgEl(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function ensureSvg() {
    if (gArt) return true;
    var sky = $("skyGroup");
    if (!sky) return false;
    var g = svgEl("g", { id: "zodiacoPacote" });
    gFios = svgEl("g", { id: "zodiacoFios", "pointer-events": "none" });
    gArt = svgEl("g", { id: "zodiacoArte" });
    gGlyph = svgEl("g", { id: "zodiacoGlifos", "pointer-events": "none" });
    gLink = svgEl("g", { id: "zodiacoLigacoes", "pointer-events": "none" });
    gHi = svgEl("g", { id: "zodiacoDestaque", "pointer-events": "none" });
    g.append(gFios, gArt, gGlyph, gLink, gHi);
    sky.appendChild(g);
    return true;
  }

  function selectedPoints() {
    var pts = [];
    state.selected.forEach(function (id) {
      var p = null;
      if (id === "axis:ASC") p = ascPoint();
      else if (id.indexOf("sign:") === 0) p = state.signPts[+id.slice(5)];
      else if (id.indexOf("body:") === 0) {
        var b = state.bodies.filter(function (x) { return x.id === id; })[0];
        if (b) p = bodyPoint(b.name);
      }
      if (p) pts.push({ id: id, x: p.x, y: p.y });
    });
    return pts;
  }

  function drawSvg() {
    if (!ensureSvg()) return;
    gFios.replaceChildren();
    gArt.replaceChildren(); gGlyph.replaceChildren();
    gLink.replaceChildren(); gHi.replaceChildren();
    state.signPts = CHAINS.map(function (chain) {
      var pts = chain.map(starPoint).filter(Boolean);
      if (!pts.length) return null;
      return {
        x: pts.reduce(function (s, p) { return s + p.x; }, 0) / pts.length,
        y: pts.reduce(function (s, p) { return s + p.y; }, 0) / pts.length,
        spread: Math.max.apply(null, pts.map(function (p) {
          return Math.hypot(p.x - pts[0].x, p.y - pts[0].y);
        }).concat([24])),
        pts: pts
      };
    });
    if (toggleValue("asterismo")) {
      /* Fios das 12 zodiacais + complementares, estrela a estrela. */
      CHAINS.concat(EXTRA_CHAINS).forEach(function (chain) {
        var pts = chain.map(starPoint).filter(Boolean);
        if (pts.length < 2) return;
        gFios.appendChild(svgEl("polyline", {
          points: pts.map(function (p) { return p.x + "," + p.y; }).join(" "),
          fill: "none", stroke: "#b49bdc", "stroke-width": 1.3, opacity: 0.85,
          "stroke-linejoin": "round",
          style: "filter:drop-shadow(0 0 2px rgba(180,155,220,.8))"
        }));
      });
    }
    if (state.arte) state.signPts.forEach(function (c, i) {
      if (!c) return;
      var s = Math.max(38, Math.min(120, c.spread * 1.5));
      var path = svgEl("path", {
        d: ART[i], fill: "none",
        stroke: state.selected.has("sign:" + i) ? "#ffe58a" : "#e3adff",
        "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round",
        opacity: state.selected.has("sign:" + i) ? 0.95 : 0.5,
        transform: "translate(" + c.x + " " + c.y + ") scale(" + (s / 100) + ") translate(-50 -50)",
        style: "pointer-events:stroke;cursor:pointer;filter:drop-shadow(0 0 3px rgba(227,173,255,.8))"
      });
      path.addEventListener("click", function () { toggleSelect("sign:" + i); });
      gArt.appendChild(path);
    });
    if (state.glifos) {
      state.signPts.forEach(function (c, i) {
        if (!c) return;
        var t = svgEl("text", {
          x: c.x, y: c.y + 30, "text-anchor": "middle", "font-size": 20,
          fill: "#f2d8ff",
          style: "font-family:Georgia,serif;filter:drop-shadow(0 0 4px rgba(196,161,240,.95))"
        });
        t.textContent = SIGN_GLYPH[i];
        gGlyph.appendChild(t);
      });
      state.bodies.forEach(function (b) {
        var p = bodyPoint(b.name);
        if (!p) return;
        var t = svgEl("text", {
          x: p.x + 11, y: p.y - 9, "font-size": 17, fill: "#ffe9b8",
          style: "font-family:Georgia,serif;filter:drop-shadow(0 0 4px rgba(255,205,110,.95))"
        });
        t.textContent = b.glyph;
        gGlyph.appendChild(t);
      });
    }
    var pts = selectedPoints();
    for (var i = 0; i + 1 < pts.length; i++) {
      gLink.appendChild(svgEl("line", {
        x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y,
        stroke: "#ffe58a", "stroke-width": 1.6, "stroke-dasharray": "5 3",
        opacity: 0.9, style: "filter:drop-shadow(0 0 3px rgba(255,229,138,.9))"
      }));
    }
    pts.forEach(function (p) {
      if (p.id.indexOf("sign:") === 0) {
        var c = state.signPts[+p.id.slice(5)];
        if (c) c.pts.forEach(function (sp) {
          gHi.appendChild(svgEl("circle", {
            cx: sp.x, cy: sp.y, r: 6, fill: "rgba(255,229,138,.35)",
            stroke: "#ffe58a", "stroke-width": 1.6,
            style: "filter:drop-shadow(0 0 5px rgba(255,229,138,1))"
          }));
        });
      }
      gHi.appendChild(svgEl("circle", {
        cx: p.x, cy: p.y, r: 15, fill: "none", stroke: "#ffe58a",
        "stroke-width": 2.4,
        style: "filter:drop-shadow(0 0 6px rgba(255,229,138,1))"
      }));
      gHi.appendChild(svgEl("circle", {
        cx: p.x, cy: p.y, r: 21, fill: "none", stroke: "rgba(255,229,138,.45)",
        "stroke-width": 1.2
      }));
    });
  }

  /* ---------- Painel ---------- */
  var panel, infoBox, interpBox;
  var TOGGLES = [
    ["ecliptica", "Eclíptica e signos", "rbSigns"],
    ["arte", "Arte da constelação", null],
    ["asterismo", "Asterismo", "zLines"],
    ["glifos", "Glifos", null],
    ["casas", "Casas", "rbHouses"],
    ["aspectos", "Aspectos", "rbAspects"]
  ];
  function setNative(id, on) {
    var el = $(id);
    if (el && el.checked !== on) {
      el.checked = on;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
  function toggleValue(key) {
    var t = TOGGLES.filter(function (x) { return x[0] === key; })[0];
    if (t[2]) { var el = $(t[2]); return !!(el && el.checked); }
    return !!state[key];
  }
  function setToggle(key, on) {
    var t = TOGGLES.filter(function (x) { return x[0] === key; })[0];
    if (t[2]) setNative(t[2], on); else state[key] = on;
    refresh();
  }
  function toggleSelect(id) {
    if (state.selected.has(id)) state.selected.delete(id);
    else {
      state.selected.add(id);
      if (id === "axis:ASC") setNative("rbSigns", true);
    }
    refresh();
  }

  function infoButton(id, label) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "zp-info" + (state.selected.has(id) ? " zp-sel" : "");
    b.setAttribute("aria-pressed", String(state.selected.has(id)));
    b.textContent = label;
    b.onclick = function () { toggleSelect(id); };
    return b;
  }
  function note(text) {
    var p = document.createElement("p");
    p.className = "zp-note"; p.textContent = text;
    return p;
  }

  function renderInfo(date) {
    if (!infoBox) return;
    infoBox.replaceChildren();
    if (state.trad === "ocidental") {
      if (!state.bodies.length) {
        infoBox.appendChild(note("Motor astronômico indisponível nesta data."));
        return;
      }
      if (state.asc !== null) {
        var ai = Math.floor(norm(state.asc) / 30);
        infoBox.appendChild(infoButton("axis:ASC",
          "Ascendente em " + SIGNS[ai] + " " + fmt(norm(state.asc) % 30) + "°"));
      }
      state.bodies.forEach(function (b) {
        var i = Math.floor(b.lon / 30);
        infoBox.appendChild(infoButton(b.id,
          b.glyph + " " + b.name + " em " + SIGNS[i] + " " + fmt(b.lon % 30) + "°" +
          (b.house ? " · Casa " + b.house : "")));
      });
      var grid = document.createElement("div");
      grid.className = "zp-signs";
      SIGNS.forEach(function (name, i) {
        grid.appendChild(infoButton("sign:" + i, SIGN_GLYPH[i] + " " + name));
      });
      infoBox.appendChild(grid);
      infoBox.appendChild(note("Clique para acender no mapa; clique em vários " +
        "para ver a ligação entre eles."));
    } else if (state.trad === "hindu") {
      var ayan = 24.2 + (date.getFullYear() - 2025) * 0.01397;
      infoBox.appendChild(note("Zodíaco sideral (védico), amarrado nas " +
        "constelações. Ayanamsa de Lahiri aproximado: " + fmt(ayan) + "°."));
      state.bodies.forEach(function (b) {
        var sid = norm(b.lon - ayan), i = Math.floor(sid / 30);
        infoBox.appendChild(infoButton(b.id,
          b.glyph + " " + b.name + " em " + SIGNS[i] + " " + fmt(sid % 30) +
          "° (sideral)"));
      });
      infoBox.appendChild(note("Compare com a aba Ocidental: a diferença é o " +
        "desencontro entre signo tropical e constelação. Nakshatras e dashas: fila."));
    } else if (state.trad === "chines") {
      var animals = ["Rato", "Boi", "Tigre", "Coelho", "Dragão", "Serpente",
        "Cavalo", "Cabra", "Macaco", "Galo", "Cão", "Porco"];
      var elements = ["Madeira", "Fogo", "Terra", "Metal", "Água"];
      var y = date.getFullYear();
      infoBox.appendChild(note("Horóscopo chinês — ano de " + y + ": " +
        animals[((y - 4) % 12 + 12) % 12] + " de " +
        elements[Math.floor((((y - 4) % 10) + 10) % 10 / 2)] + "."));
      infoBox.appendChild(note("Aproximação pelo ano civil: o ano chinês vira " +
        "no Ano Novo Chinês (jan/fev), não em 1º de janeiro. Pilares de mês, " +
        "dia e hora (Ba Zi) com calendário lunissolar: fila."));
    } else {
      infoBox.appendChild(note("Constelações Tupi-Guarani — reconstrução " +
        "moderna a partir de Germano Afonso. ★ = âncora sazonal documentada; " +
        "os demais são encaixe calculado. Não é zodíaco tupi histórico."));
      var md = (date.getMonth() + 1) * 100 + date.getDate();
      TUPI.forEach(function (t, i) {
        var next = TUPI[(i + 1) % 12];
        var start = t[1] * 100 + t[2], end = next[1] * 100 + next[2];
        var current = start < end ? (md >= start && md < end)
          : (md >= start || md < end);
        var p = note((t[3] ? "★ " : "· ") + t[0] + " — " + t[2] + "/" + t[1] +
          " a " + (next[2] - 1) + "/" + next[1] + (current ? "  ← período atual" : ""));
        if (current) p.className += " zp-current";
        infoBox.appendChild(p);
      });
      infoBox.appendChild(note("Desenhar cada constelação no céu: fila " +
        "(Homem Velho já tem linhas conferidas)."));
    }
    renderInterp();
  }

  function renderInterp() {
    if (!interpBox) return;
    var lines = [];
    state.selected.forEach(function (id) {
      if (id === "axis:ASC" && state.asc !== null) {
        var ai = Math.floor(norm(state.asc) / 30);
        lines.push("Ascendente em " + SIGNS[ai] + ": leitura tradicional — " +
          THEMES[ai] + ".");
      } else if (id.indexOf("sign:") === 0) {
        var i = +id.slice(5);
        lines.push(SIGN_GLYPH[i] + " " + SIGNS[i] + ": leitura tradicional — " +
          THEMES[i] + ".");
      } else {
        var b = state.bodies.filter(function (x) { return x.id === id; })[0];
        if (b) {
          var si = Math.floor(b.lon / 30);
          lines.push(b.glyph + " " + b.name + " em " + SIGNS[si] +
            (b.house ? ", casa " + b.house : "") +
            ": leitura tradicional — " + THEMES[si] + ".");
        }
      }
    });
    interpBox.textContent = lines.length
      ? lines.join("\n") + "\nLeitura tradicional simbólica, não previsão factual."
      : "";
  }

  function buildPanel() {
    var host = $("reZodiac");
    if (!host || $("zodiacoPacotePanel")) return false;
    var style = document.createElement("style");
    style.textContent =
      ".zp-tabs{display:flex;flex-wrap:wrap;gap:4px;margin:8px 0}" +
      ".zp-tabs button,.zp-info{font:inherit;font-size:12px;cursor:pointer;" +
      "border:1px solid var(--line,#445);border-radius:8px;padding:5px 8px;" +
      "background:var(--soft,transparent);color:var(--ink,inherit)}" +
      ".zp-tabs button[aria-pressed=true]{border-color:#c4a1f0;color:#e3adff}" +
      ".zp-info{display:block;width:100%;text-align:left;margin:3px 0}" +
      ".zp-info.zp-sel{border-color:#ffe58a;color:#ffe58a}" +
      ".zp-signs{display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-top:6px}" +
      ".zp-signs .zp-info{margin:0}" +
      ".zp-note{font-size:11px;color:var(--muted,#99a);margin:6px 0}" +
      ".zp-current{color:#ffe58a}" +
      ".zp-toggles{display:grid;grid-template-columns:1fr 1fr;gap:3px}" +
      "#zodiacoInterp{white-space:pre-wrap;font-size:12px;margin-top:6px}";
    document.head.appendChild(style);

    panel = document.createElement("div");
    panel.id = "zodiacoPacotePanel";
    var tabs = document.createElement("div");
    tabs.className = "zp-tabs";
    [["ocidental", "Ocidental · tropical"], ["hindu", "Hindu · védico"],
     ["chines", "Chinês"], ["tupi", "Tupi-Guarani"]].forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = t[1]; b.dataset.trad = t[0];
      b.setAttribute("aria-pressed", String(state.trad === t[0]));
      b.onclick = function () { state.trad = t[0]; refresh(); };
      tabs.appendChild(b);
    });
    panel.appendChild(tabs);

    var toggles = document.createElement("div");
    toggles.className = "zp-toggles";
    TOGGLES.forEach(function (t) {
      var label = document.createElement("label");
      label.className = "layeritem";
      var box = document.createElement("input");
      box.type = "checkbox"; box.dataset.zpToggle = t[0];
      box.checked = toggleValue(t[0]);
      box.onchange = function () { setToggle(t[0], box.checked); };
      label.append(box, document.createTextNode(" " + t[1]));
      toggles.appendChild(label);
    });
    panel.appendChild(toggles);

    var actions = document.createElement("div");
    actions.className = "zp-tabs";
    var all = document.createElement("button");
    all.type = "button"; all.textContent = "Selecionar tudo";
    all.onclick = function () {
      TOGGLES.forEach(function (t) {
        if (t[2]) setNative(t[2], true); else state[t[0]] = true;
      });
      refresh();
    };
    var clear = document.createElement("button");
    clear.type = "button"; clear.textContent = "Limpar seleção";
    clear.onclick = function () { state.selected.clear(); refresh(); };
    actions.append(all, clear);
    panel.appendChild(actions);

    infoBox = document.createElement("div");
    panel.appendChild(infoBox);
    interpBox = document.createElement("div");
    interpBox.id = "zodiacoInterp";
    panel.appendChild(interpBox);

    var astral = $("rbAstral");
    if (astral && astral.parentNode === host) host.insertBefore(panel, astral);
    else host.appendChild(panel);
    return true;
  }

  function syncPanel() {
    if (!panel) return;
    panel.querySelectorAll("[data-trad]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(state.trad === b.dataset.trad));
    });
    panel.querySelectorAll("[data-zp-toggle]").forEach(function (box) {
      box.checked = toggleValue(box.dataset.zpToggle);
    });
  }

  var lastSig = "";
  function refresh() {
    var date = simulatedDate();
    compute(date);
    drawSvg();
    renderInfo(date);
    syncPanel();
  }
  function tick() {
    if (!buildPanel()) return;
    var first = document.querySelector("#stars circle");
    var sig = [($("inputYear") || {}).value, ($("inputMonth") || {}).value,
      ($("inputDay") || {}).value, ($("timeSlider") || {}).value,
      ($("observerLat") || {}).value, ($("observerLon") || {}).value,
      first ? first.getAttribute("cx") : "",
      document.querySelectorAll("#planetLayer circle").length,
      TOGGLES.map(function (t) { return toggleValue(t[0]) ? 1 : 0; }).join("")
    ].join("|");
    if (sig !== lastSig) { lastSig = sig; refresh(); }
  }

  document.addEventListener("change", function () { lastSig = ""; });
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", tick);
  else tick();
  setInterval(tick, 900);

  window.AtlasZodiaco = {
    refresh: refresh,
    selected: function () { return Array.from(state.selected); },
    select: toggleSelect
  };
})();
