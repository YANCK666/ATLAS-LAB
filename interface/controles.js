
/* =====================================================
   ATLAS — RevG8.4.3
   Ligação funcional dos controles de visibilidade
   ===================================================== */

(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  const layer = name => document.querySelector(
    `#layerControls input[data-layer="${name}"]`
  );

  const normalize = value => String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  const definitions = [
    ["Continentes e países", () => layer("borders")],
    ["Latitude e longitude", () => layer("graticule")],
    ["Trópicos", () => layer("tropics")],
    ["Visual", () => layer("visual")],
    ["Estrelas e constelações", () => layer("stars")],
    ["Sol", () => layer("light")],
    ["Lua", () => layer("moon")],
    ["Atmosfera", () => layer("dark")],
    ["Fusos horários", () => layer("timezones")],
    ["Planetas", () => $("showPlanets")],
    ["Nomes dos planetas", () => $("showPlanetNames")],
    ["Pontos estelares", () => $("atlasStarDots")],
    ["Limites celestes", () => $("zBounds")],
    ["Traçados das constelações", () => $("zLines")],
    ["Nomes das constelações", () => $("zNames")],
    ["Símbolos zodiacais", () => $("zArt")],
    ["Nomes das estrelas", () => $("starNames")],
    ["Fronteiras estaduais", () => $("stateToggle")],
    ["Nomes estaduais", () => $("stateNameToggle")],
    ["Divisões administrativas", () => $("atlasAdmin")]
  ];

  const controls = new Map(
    definitions.map(([name, getter]) => [
      normalize(name), getter
    ])
  );

  let host;
  let mirror;
  let running = false;

  function dispatch(control, value) {
    if (!control || control.disabled) return false;

    control.checked = Boolean(value);

    control.dispatchEvent(
      new Event("input", {
        bubbles: true
      })
    );

    control.dispatchEvent(
      new Event("change", {
        bubbles: true
      })
    );

    return true;
  }

  function sourceFor(row) {
    const name = normalize(
      row.querySelector(".a842-layer-name")
        ?.textContent || row.textContent
    );

    return controls.get(name)?.() || null;
  }

  function synchronizeRows() {
    if (!mirror) return;

    for (const row of mirror.querySelectorAll(
      ".a842-layer-row"
    )) {
      const input = row.querySelector(
        'input[type="checkbox"]'
      );

      if (!input) continue;

      const source = sourceFor(row);

      if (source) {
        input.checked = source.checked;
        input.disabled = source.disabled;
      }

      row.dataset.active = String(input.checked);

      row.dataset.disabled = String(input.disabled);

      row.setAttribute(
        "aria-checked",
        String(input.checked)
      );

      row.setAttribute(
        "aria-disabled",
        String(input.disabled)
      );
    }

    window.atlasHierarchy842?.synchronize?.();
  }

  function toggleRow(row) {
    if (running) return;

    const input = row.querySelector(
      'input[type="checkbox"]'
    );

    if (!input) return;

    const source = sourceFor(row);

    if (source?.disabled || input.disabled) {
      synchronizeRows();
      return;
    }

    running = true;

    try {
      const next = !(
        source ? source.checked : input.checked
      );

      if (source) {
        dispatch(source, next);
      } else {
        /* Polaris e outros controles internos
           preservam seu encaminhamento original. */

        dispatch(input, next);
      }

      synchronizeRows();

    } finally {
      running = false;
    }
  }

  function connectRows() {
    if (!mirror) return;

    for (const row of mirror.querySelectorAll(
      ".a842-layer-row"
    )) {
      if (row.dataset.connected843) continue;

      row.dataset.connected843 = "true";

      row.tabIndex = 0;

      row.setAttribute("role", "checkbox");

      row.addEventListener("keydown", event => {
        if (
          event.key !== " " &&
          event.key !== "Enter"
        ) return;

        event.preventDefault();
        event.stopPropagation();

        toggleRow(row);
      });
    }
  }

  function installClickHandler() {
    mirror.addEventListener("click", event => {
      const row = event.target.closest(
        ".a842-layer-row"
      );

      if (!row || !mirror.contains(row)) return;

      /* Impede o clique duplo do label e do input.
         Cada interação altera o estado uma vez. */

      event.preventDefault();
      event.stopImmediatePropagation();

      toggleRow(row);

    }, true);
  }

  function installStyle() {
    const style = document.createElement("style");

    style.id = "atlas-controls-843";

    style.textContent = `
      #atlasLayerMirror .a842-layer-row {
        pointer-events: auto !important;
        user-select: none;
        touch-action: manipulation;
      }

      #atlasLayerMirror .a842-layer-row > * {
        pointer-events: none;
      }

      #atlasLayerMirror
      .a842-layer-row[data-disabled="true"] {
        opacity: .45;
        cursor: not-allowed;
      }

      #atlasLayerMirror .a842-layer-row:focus-visible {
        outline: 1px solid var(--layer-color);
        outline-offset: 1px;
      }

      #mapwrap[data-hierarchy-territory="off"]
      :is(
        #landGroup,
        #atlasTerritoryVisual,
        #stateBorders,
        #stateLabels,
        #searchHighlight,
        #rgNight,
        #v3-landGroup,
        #v3-atlasTerritoryVisual,
        #v3-stateBorders,
        #v3-stateLabels,
        #v3-searchHighlight,
        #v3-rgNight
      ) {
        display: none !important;
      }
    `;

    document.head.append(style);
  }

  function synchronizeTerritory() {
    const control = layer("borders");

    if (!control) return;

    const state = control.checked ? "on" : "off";

    if (
      host.getAttribute(
        "data-hierarchy-territory"
      ) !== state
    ) {
      host.setAttribute(
        "data-hierarchy-territory",
        state
      );
    }
  }

  function synchronize() {
    connectRows();
    synchronizeRows();
    synchronizeTerritory();
  }

  function init() {
    host = $("mapwrap");
    mirror = $("atlasLayerMirror");

    if (!host || !mirror) return;

    if (window.atlasControls843) return;

    installStyle();
    installClickHandler();

    document.addEventListener("change", () => {
      if (!running) {
        queueMicrotask(synchronize);
      }
    });

    document.addEventListener("input", () => {
      if (!running) {
        queueMicrotask(synchronize);
      }
    });

    document.addEventListener(
      "fullscreenchange",
      synchronize
    );

    const observer = new MutationObserver(() => {
      connectRows();
    });

    observer.observe(mirror, {
      childList: true,
      subtree: true
    });

    setInterval(synchronize, 250);

    synchronize();

    window.atlasControls843 = {
      version: "8.4.3",
      synchronize
    };

    console.info(
      "ATLAS RevG8.4.3 — Controles conectados."
    );
  }

  if (document.readyState === "complete") {
    init();
  } else {
    window.addEventListener(
      "load", init, { once: true }
    );
  }
})();
