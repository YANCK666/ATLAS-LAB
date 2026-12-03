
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
