
/* =====================================================
   ATLAS — RevG8.4.2
   Hierarquia funcional e interface de camadas
   ===================================================== */

(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  const layer = name => document.querySelector(
    `#layerControls [data-layer="${name}"]`
  );

  const groups = [
    {
      id: "reference",
      name: "Referência",
      color: "#b298d9",
      items: [
        ["Polaris", "Polaris"],
        ["Visual", "Visual"]
      ]
    },
    {
      id: "sky",
      name: "Céu",
      color: "#779ce0",
      items: [
        ["Sol", "Sol"],
        ["Lua", "Lua"],
        ["Planetas", "Planetas"],
        ["Nomes dos planetas", "Nomes dos planetas", 1],
        ["Céu Estelar", "Estrelas e constelações"],
        ["Estrelas (pontos)", "Pontos estelares", 1],
        ["Nomes das estrelas", "Nomes das estrelas", 1],
        ["Limites celestes", "Limites celestes", 1],
        ["Traçados", "Traçados das constelações", 1],
        ["Nomes das constelações", "Nomes das constelações", 1],
        ["Símbolos zodiacais", "Símbolos zodiacais", 1]
      ]
    },
    {
      id: "atmosphere",
      name: "Atmosfera",
      color: "#78bc91",
      items: [
        ["Sombra (Noite)", "Atmosfera"],["Ventos · modelo","Ventos · modelo"],["Nuvens · cobertura local","Nuvens · cobertura local"],["Precipitação · modelo","Precipitação · modelo"],["Neve · modelo","Neve · modelo"]
      ]
    },
    {
      id: "surface",
      name: "Superfície",
      color: "#d8c36b",
      items: [
        ["Países", "Continentes e países"],
        ["Fronteiras estaduais", "Fronteiras estaduais", 1],
        ["Nomes estaduais", "Nomes estaduais", 1],
        ["Divisões mundiais locais", "Divisões administrativas", 1],
        ["Lat/Long", "Latitude e longitude"],
        ["Grade espacial progressiva", "Grade espacial progressiva"],
        ["Trópicos", "Trópicos"],
        ["Fusos Horários", "Fusos horários"],
        ["Rios","Rios"],["Lagos","Lagos"],["Água regional · OSM","Água regional · OSM"],["Fluxo potencial","Fluxo potencial"],["Geologia · GLiM","Litologia superficial · GLiM"]
      ]
    }
    ,{id:"subsoil",name:"Subsolo",color:"#db925b",items:[]}
  ];

  const registry = new Map();

  let host;
  let pending = false;

  function register(id, parent, control, selectors) {
    registry.set(id, {
      parent,
      control,
      selectors
    });
  }

  function effective(id, visited = new Set()) {
    const item = registry.get(id);

    if (!item) return true;
    if (visited.has(id)) return false;

    visited.add(id);

    const control = item.control?.();

    return (!control || control.checked) &&
      (!item.parent || effective(item.parent, visited));
  }

  function defineHierarchy() {

    register(
      "territory", null,
      () => layer("borders"),
      [
        "#landGroup",
        "#atlasTerritoryVisual",
        "#stateBorders",
        "#stateLabels",
        "#searchHighlight",
        "#rgNight"
      ]
    );

    register(
      "state-borders", "territory",
      () => $("stateToggle"),
      ["#stateBorders"]
    );

    register(
      "state-names", "territory",
      () => $("stateNameToggle"),
      ["#stateLabels"]
    );

    register(
      "stars", null,
      () => layer("stars"),
      [
        "#stars",
        "#starLabels",
        "#constellations",
        "#constellationBounds",
        "#zodiacNames",
        "#zodiacArt"
      ]
    );

    const stars = [
      ["star-dots", "atlasStarDots", "#stars"],
      ["star-names", "starNames", "#starLabels"],
      ["const-bounds", "zBounds", "#constellationBounds"],
      ["const-lines", "zLines", "#constellations"],
      ["const-names", "zNames", "#zodiacNames"],
      ["zodiac-art", "zArt", "#zodiacArt"]
    ];

    for (const [id, control, target] of stars) {
      register(
        id, "stars",
        () => $(control),
        [target]
      );
    }

    register(
      "atmosphere", null,
      () => layer("dark"),
      ["#nightShadow", "#rgNight"]
    );

    register(
      "urban", "atmosphere",
      () => $("rgUrban"),
      ["#rgNight"]
    );
  }

  function buildHierarchyCSS() {
    const rules = [];

    for (const [id, item] of registry) {
      for (const target of item.selectors) {

        const targets = [
          target,
          target.replace("#", "#v3-")
        ];

        for (const selector of targets) {
          rules.push(`
            #mapwrap[data-hierarchy-${id}="off"]
            ${selector} {
              display: none !important;
            }
          `);
        }
      }
    }

    const style = document.createElement("style");
    style.id = "atlas-hierarchy-842";
    style.textContent = rules.join("\n");

    document.head.append(style);
  }

  function normalize(text) {
    return String(text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  /* Reorganiza os próprios controles da janela.
     Não cria novas caixas de seleção. */

  function layerIcon(title){
    const t=normalize(title);
    const patterns=[
      [/grade|latitude|longitude/,'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>'],
      [/pais|continente|fronteira|divis|territor/,'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>'],
      [/nome/,'<path d="M4 5h16M12 5v14M8 19h8"/>'],
      [/sol$/,'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>'],
      [/lua/,'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>'],
      [/estrela|constel|polaris|zodiac|celeste|visual/,'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/>'],
      [/planeta|tropico/,'<circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="11" ry="3" transform="rotate(-30 12 12)"/>'],
      [/vento|fluxo/,'<path d="M3 8h13a3 3 0 1 0-3-3M3 12h17M3 16h10a3 3 0 1 1-3 3"/>'],
      [/nuvem|atmosfera/,'<path d="M6 18a4 4 0 0 1 0-8 6 6 0 0 1 11-2 5 5 0 0 1 1 10Z"/>'],
      [/rio|lago|agua|precipit/,'<path d="M12 3C9 8 5 12 5 15a7 7 0 0 0 14 0c0-3-4-7-7-12Z"/>'],
      [/neve/,'<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3"/>'],
      [/geolog|litolog|relevo|solo/,'<path d="m3 19 7-13 4 7 3-5 4 11Z"/>'],
      [/fuso|tempo|relog/,'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>'],
      [/satel/,'<path d="m8 8 8 8m-6-10 8 8-4 4-8-8Z M3 3l5 1-4 4ZM21 21l-5-1 4-4Z"/>']
    ];
    const body=patterns.find(([p])=>p.test(t))?.[1]||'<path d="m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>';
    const span=document.createElement('span');span.className='a842-option-icon';span.setAttribute('aria-hidden','true');span.innerHTML='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';return span;
  }
  function decorateOptions(mirror){for(const row of mirror.querySelectorAll('label.a842-layer-row')){if(row.querySelector('.a842-option-icon'))continue;const title=row.querySelector('.a842-layer-name')?.textContent||row.textContent;row.insertBefore(layerIcon(title),row.querySelector('.a842-layer-name')||row.firstChild);}}
  function organizeLayerPanel() {
    const panel = $("atlasLayerPanel");
    const mirror = $("atlasLayerMirror");

    if (!panel || !mirror) return;

    if (mirror.dataset.organized842) return;

    const labels = Array.from(
      mirror.querySelectorAll("label")
    );

    if (!labels.length) return;

    const available = new Map();

    for (const label of labels) {
      const name = normalize(label.textContent);
      available.set(name, label);
    }

    const used = new Set();

    for (const group of groups) {
      const container = document.createElement("section");
      container.className = "a842-layer-group";

      container.style.setProperty(
        "--layer-color", group.color
      );

      const heading = document.createElement("h4");
      heading.textContent = group.name;

      container.append(heading);

      let count = 0;

      for (const [original, title, depth = 0] of group.items) {
        const label = available.get(normalize(original));

        if (!label || used.has(label)) continue;

        used.add(label);

        label.classList.add("a842-layer-row");

        label.dataset.depth = depth;
        label.dataset.layerGroup = group.id;

        label.style.setProperty(
          "--layer-color", group.color
        );

        const input = label.querySelector("input");

        if (!input) continue;

        /* Mantém o input original e seus eventos. */

        for (const node of Array.from(label.childNodes)) {
          if (node.nodeType === Node.TEXT_NODE) {
            node.remove();
          }
        }

        const name = document.createElement("span");
        name.className = "a842-layer-name";
        name.textContent = title;

        const indicator = document.createElement("span");
        indicator.className = "a842-indicator";
        indicator.setAttribute("aria-hidden", "true");

        label.append(name, indicator);

        container.append(label);

        count++;
      }

      if (count) mirror.append(container);
    }

    /* Preserva controles não classificados. */

    const remaining = labels.filter(
      label => !used.has(label)
    );

    if (remaining.length) {
      const other = document.createElement("section");

      other.className = "a842-layer-group";

      other.style.setProperty(
        "--layer-color", "#a3a9b4"
      );

      const title = document.createElement("h4");
      title.textContent = "Outras funções";

      other.append(title);

      for (const label of remaining) {
        label.classList.add("a842-layer-row");
        other.append(label);
      }

      mirror.append(other);
    }

    mirror.dataset.organized842 = "true";
  }

  function decorateCameraControls() {
    const lock = $("cameraLock");

    if (lock) {
      lock.classList.add("a842-lock");

      function syncLock() {
        const locked =
          lock.getAttribute("aria-pressed") === "true";

        lock.innerHTML = `
          <svg viewBox="0 0 24 24"
               width="19" height="19"
               fill="none"
               stroke="currentColor"
               stroke-width="1.6"
               stroke-linecap="round"
               stroke-linejoin="round">
            <rect x="5" y="10"
                  width="14" height="11" rx="2"/>
            ${
              locked
              ? '<path d="M8 10V6a4 4 0 0 1 8 0v4"/>'
              : '<path d="M8 10V6a4 4 0 0 1 8 0"/>'
            }
            <path d="M12 14v3"/>
          </svg>
        `;

        lock.dataset.locked = String(locked);
      }

      syncLock();

      new MutationObserver(syncLock).observe(lock, {
        attributes: true,
        attributeFilter: ["aria-pressed"]
      });
    }

    for (const id of [
      "cameraLock",
      "btnZoomIn",
      "btnZoomOut"
    ]) {
      $(id)?.classList.add("a842-camera");
    }

    /* Mantém os comandos originais.
       Oculta apenas os acessos redundantes. */

    const duplicatedTitles = [
      "Camadas",
      "Modos de visualização",
      "Observacao optica dos astros"
    ].map(normalize);

    for (const b of host.querySelectorAll(
      ".map-controls button"
    )) {
      if (duplicatedTitles.includes(normalize(b.title))) {
        b.classList.add("a842-redundant");
      }
    }

    $("mapTimeButton")?.classList.add("a842-redundant");
    $("atlasHeightToggle")?.classList.add("a842-redundant");
  }

  function moveLocalSurface665(mirror){const target=mirror.querySelector('.a842-layer-group:has([data-layer-group="surface"])');if(!target)return;const names=['ruas · osm','edificacoes · osm','cursos de agua locais · osm','lagos e represas locais · osm'];for(const row of mirror.querySelectorAll('label')){if(!names.includes(normalize(row.textContent)))continue;if(row.parentElement!==target){row.classList.add('a842-layer-row');row.dataset.layerGroup='surface';target.append(row);}}}
  const defaults69=new WeakMap(),closed69=new Map();function accordion69(mirror){const palette={"Sheol":"#e35b60","Subsolo":"#db925b","Superfície":"#d8c36b","Atmosfera":"#78bc91","Céu":"#779ce0","Referência":"#b298d9","Outras funções":"#a3a9b4"};for(const name of Object.keys(palette).slice(0,6)){if(![...mirror.querySelectorAll("section h4")].some(h=>(h.dataset.name69||h.textContent)===name)){const sec=document.createElement("section");sec.className="a842-layer-group";sec.dataset.atlasGroup=name;const h=document.createElement("h4");h.textContent=name;sec.append(h);mirror.append(sec);}}const sections=[...mirror.querySelectorAll('section.a842-layer-group')];for(const section of sections){const heading=section.querySelector('h4');if(!heading)continue;const name=heading.dataset.name69||heading.textContent;heading.dataset.name69=name;section.style.setProperty("--layer-color",palette[name]||"#a3a9b4");const canonical=sections.find(x=>x!==section&&x.querySelector('h4')?.dataset.name69===name);if(canonical&&sections.indexOf(canonical)<sections.indexOf(section)){for(const row of [...section.children])if(row!==heading)canonical.append(row);section.remove();continue;}const inputs=[...section.querySelectorAll('label input[type=checkbox]')];for(const c of inputs)if(!defaults69.has(c))defaults69.set(c,c.checked);if(!heading.dataset.ready69){heading.dataset.ready69='1';heading.replaceChildren();const b=document.createElement('button'),eye=document.createElement('button');b.type=eye.type='button';b.className='a69-expand';eye.className='a69-eye';b.onclick=()=>{closed69.set(name,!(closed69.get(name)??true));accordion69(mirror);};eye.onclick=()=>{const rows=[...section.querySelectorAll('label input[type=checkbox]')].filter(c=>!c.disabled);const on=!rows.some(c=>c.checked);for(const c of rows)if(c.checked!==on)c.click();accordion69(mirror);};heading.append(b,eye);}const closed=closed69.get(name)??true;section.dataset.closed69=String(closed);const n=inputs.filter(c=>c.checked).length;heading.firstChild.textContent=(closed?'▸ ':'▾ ')+name+' · '+n+'/'+inputs.length;heading.firstChild.setAttribute('aria-expanded',String(!closed));heading.lastChild.innerHTML=n?'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>':'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM3 3l18 18"/></svg>';heading.lastChild.disabled=!inputs.length;heading.lastChild.title=n?'Desativar categoria':'Ativar categoria';}const ordered=[...mirror.querySelectorAll('section.a842-layer-group')].sort((a,b)=>Object.keys(palette).indexOf(a.querySelector('h4')?.dataset.name69)-Object.keys(palette).indexOf(b.querySelector('h4')?.dataset.name69));for(let j=0;j<ordered.length;j++){ordered[j].style.order=String(j+1);}if(!mirror.querySelector('.a69-global')){const bar=document.createElement('div');bar.className='a69-global';for(const [name,fn] of [['Expandir',()=>{for(const x of mirror.querySelectorAll('h4[data-name69]'))closed69.set(x.dataset.name69,false);}],['Recolher',()=>closed69.clear()],['Restaurar padrão',()=>{for(const c of mirror.querySelectorAll('label input[type=checkbox]'))if(!c.disabled&&defaults69.has(c)&&c.checked!==defaults69.get(c))c.click();}]]){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>{fn();accordion69(mirror);};bar.append(b);}mirror.prepend(bar);}}
  function synchronize() {
    pending = false;

    for (const [id] of registry) {
      const attr = "data-hierarchy-" + id;
      const value = effective(id) ? "on" : "off";

      if (host.getAttribute(attr) !== value) {
        host.setAttribute(attr, value);
      }
    }

    const mirror = $("atlasLayerMirror");

    if (!mirror) return;
    moveLocalSurface665(mirror);decorateOptions(mirror);accordion69(mirror);

    for (const label of mirror.querySelectorAll(
      ".a842-layer-row"
    )) {
      const input = label.querySelector("input");

      if (!input) continue;

      label.dataset.active = String(input.checked);

      let inherited = true;

      if (label.dataset.depth === "1") {
        const group = label.dataset.layerGroup;

        if (group === "surface") {
          inherited = effective("territory");
        }

        if (group === "sky") {
          const name = normalize(label.textContent);

          inherited = name.includes("planetas")
            ? ($("showPlanets")?.checked ?? true)
            : effective("stars");
        }
      }

      label.dataset.inherited = String(inherited);
    }
  }

  function schedule() {
    if (pending) return;

    pending = true;

    requestAnimationFrame(synchronize);
  }

  function installStyle() {
    const style = document.createElement("style");

    style.id = "atlas-interface-842";

    style.textContent = `
      #atlasLayerMirror section[data-closed69="true"] > :not(h4){display:none!important}
      #atlasLayerMirror h4{display:flex;align-items:center;gap:4px}
      #atlasLayerMirror h4 button{color:var(--layer-color);background:transparent;border:1px solid #ffffff22;padding:5px;border-radius:4px}
      #mapwrap #atlasLayerMirror .a842-layer-group h4 button.a69-expand,#mapwrap #atlasLayerMirror .a842-layer-group h4 button.a69-eye{color:var(--layer-color)!important;border-color:color-mix(in srgb,var(--layer-color) 50%,transparent)!important;background:color-mix(in srgb,var(--layer-color) 12%,#151920)!important;font-size:12px!important}
      .a69-expand{flex:1;text-align:left}.a69-global{display:flex;flex-wrap:wrap;gap:4px}
      /* Barra antiga: preservada no DOM,
         retirada da área de observação. */

      #mapwrap #rg71Toolbar {
        display: none !important;
      }

      #mapwrap .a842-redundant {
        display: none !important;
      }

      #atlasLayerPanel {
        width: 300px;
        max-height: calc(100% - 85px);
      }

      #atlasLayerMirror {
        display: flex !important;
        flex-direction: column;
        gap: 12px;
      }

      .a842-layer-group {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .a842-layer-group h4 {
        color: var(--layer-color);
        font-size: 11px;
        font-weight: 600;
        letter-spacing: .5px;
        margin: 6px 0 4px;
        padding-bottom: 5px;
        border-bottom: 1px solid #ffffff12;
      }

      #atlasLayerMirror .a842-layer-row {
        position: relative;
        display: flex !important;
        align-items: center;
        gap: 7px;
        min-height: 28px;
        padding: 6px 9px;
        margin: 0;
        border-radius: 4px;
        border-left: 3px solid #343943;
        background: #151920;
        color: #777e89;
        cursor: pointer;
        transition: background .12s, color .12s;
      }

      #atlasLayerMirror .a842-layer-row input {
        position: absolute !important;
        opacity: 0 !important;
        width: 1px !important;
        height: 1px !important;
        pointer-events: none;
      }

      #atlasLayerMirror .a842-layer-row:focus-within {
        outline: 1px solid var(--layer-color);
      }

      #atlasLayerMirror .a842-layer-row[data-active="true"] {
        color: var(--layer-color);
        border-left-color: var(--layer-color);
        background: color-mix(
          in srgb,
          var(--layer-color) 22%,
          #151920
        );
      }

      #atlasLayerMirror .a842-layer-row[data-inherited="false"] {
        opacity: .45;
      }

      #atlasLayerMirror .a842-layer-row[data-depth="1"] {
        margin-left: 13px;
      }

      #atlasLayerMirror .a842-layer-row:hover {
        filter: brightness(1.18);
      }

      .a842-option-icon {display:inline-flex;flex:0 0 13px;opacity:.78;align-items:center;}
      .atlas-grid-info {font-size:10px;color:#aab1bb;padding:2px 8px;}
      .atlas-grid-info[hidden]{display:none!important;}
      .a842-layer-name {
        flex: 1;
      }

      .a842-indicator {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #454b55;
      }

      [data-active="true"] .a842-indicator {
        background: var(--layer-color);
      }

      #mapwrap .map-controls {
        gap: 4px;
        right: 12px;
        top: 12px;
      }

      #mapwrap .map-controls button {
        border: 1px solid #353b45;
        background: #1c212a;
        color: #b7bec9;
        border-radius: 5px;
        box-shadow: none;
      }

      #mapwrap .map-controls .a842-camera {
        width: 35px;
        height: 35px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #242a33;
      }

      #mapwrap #cameraLock {
        border-radius: 7px 7px 3px 3px;
      }

      #mapwrap #btnZoomOut {
        border-radius: 3px 3px 7px 7px;
        margin-bottom: 7px;
      }

      #mapwrap #cameraLock[data-locked="true"] {
        color: #b298d9;
      }

      #mapwrap #btnFullscreen {
        color: #838b97;
      }

      #mapwrap .a84-window {
        min-width: 240px;
      }

      #mapwrap.a84-clean .map-controls {
        visibility: hidden !important;
      }
    `;

    document.head.append(style);
  }

  function init() {
    host = $("mapwrap");

    if (!host || window.atlasHierarchy842) return;

    defineHierarchy();
    buildHierarchyCSS();
    installStyle();

    organizeLayerPanel();
    decorateCameraControls();

    document.addEventListener("change", schedule);
    document.addEventListener("input", schedule);

    document.addEventListener(
      "fullscreenchange", schedule
    );

    setInterval(() => {
      organizeLayerPanel();
      synchronize();
    }, 250);

    synchronize();

    window.atlasHierarchy842 = {
      version: "8.4.2",
      registry,
      effective,
      synchronize
    };

    console.info("ATLAS RevG8.4.2 carregada.");
  }

  if (document.readyState === "complete") {
    init();
  } else {
    window.addEventListener(
      "load", init, { once: true }
    );
  }
})();
