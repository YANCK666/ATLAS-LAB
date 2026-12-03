
/* =====================================================
   ATLAS — RevG8.4
   Interface associativa e reutilização de janelas
   ===================================================== */

(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  const windows = new Map();
  const tabs = new Map();

  let root;
  let host;
  let bar;
  let zIndex = 4000;

  const storageKey = "atlas-lab-interface-84";

  const defaults = {
    compact: false,
    theme: "dark",
    font: 12,
    opacity: 100,
    positions: {}
  };

  let prefs = { ...defaults, positions: {} };

  try {
    prefs = {
      ...prefs,
      ...JSON.parse(
        localStorage.getItem(storageKey) || "{}"
      )
    };
  } catch (_) {}

  function save() {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(prefs)
      );
    } catch (_) {}
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);

    if (cls) node.className = cls;

    if (text !== undefined) {
      node.textContent = text;
    }

    return node;
  }

  function button(text, action, cls = "a83-action") {
    const b = el("button", cls, text);
    b.type = "button";
    b.onclick = action;
    return b;
  }

  function applyPreferences() {
    root.classList.toggle(
      "a83-compact",
      prefs.compact
    );

    host.classList.toggle(
      "a84-light",
      prefs.theme === "light"
    );

    host.style.setProperty(
      "--a84-font",
      prefs.font + "px"
    );

    host.style.setProperty(
      "--a84-opacity",
      prefs.opacity + "%"
    );

    save();
  }

  function raise(panel) {
    panel.style.zIndex = ++zIndex;
  }

  function remember(id, panel) {
    if (panel.hidden) return;

    prefs.positions[id] = {
      left: panel.style.left,
      top: panel.style.top,
      width: panel.style.width,
      height: panel.style.height
    };

    save();
  }

  function restore(id, panel) {
    const position = prefs.positions[id];

    if (!position) return;

    for (const key of [
      "left", "top", "width", "height"
    ]) {
      if (position[key]) {
        panel.style[key] = position[key];
      }
    }

    panel.style.right = "auto";
  }

  function makeMovable(id, panel, header) {
    if (!header) return;

    header.classList.add("a84-header");

    header.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;

      if (event.target.closest(
        "button,input,select,a"
      )) return;

      event.preventDefault();
      event.stopPropagation();

      raise(panel);

      const bounds = panel.getBoundingClientRect();
      const area = host.getBoundingClientRect();

      const startX = event.clientX;
      const startY = event.clientY;

      const left = bounds.left - area.left;
      const top = bounds.top - area.top;

      panel.style.right = "auto";
      panel.style.bottom = "auto";

      function move(e) {
        const x = left + e.clientX - startX;
        const y = top + e.clientY - startY;

        panel.style.left = Math.max(
          0,
          Math.min(host.clientWidth - 80, x)
        ) + "px";

        panel.style.top = Math.max(
          0,
          Math.min(host.clientHeight - 40, y)
        ) + "px";
      }

      function stop() {
        document.removeEventListener(
          "pointermove", move
        );

        document.removeEventListener(
          "pointerup", stop
        );

        document.removeEventListener(
          "pointercancel", stop
        );

        remember(id, panel);
      }

      document.addEventListener(
        "pointermove", move
      );

      document.addEventListener(
        "pointerup", stop
      );

      document.addEventListener(
        "pointercancel", stop
      );
    });
  }

  function decorate(id, panel) {
    if (!panel || panel.dataset.a84) return;

    panel.dataset.a84 = "true";
    panel.classList.add("a84-window");

    const header =
      panel.querySelector("header") ||
      panel.firstElementChild;

    makeMovable(id, panel, header);

    if (header && header.tagName !== "INPUT") {
      const minimize = button("−", () => {
        panel.classList.toggle("a84-minimized");
      });

      minimize.title = "Minimizar janela";
      minimize.classList.add("a84-minimize");

      const close=[...header.querySelectorAll("button")].find(b=>/^[×✕X]$/i.test(b.textContent.trim()));if(close){header.insertBefore(minimize,close);close.style.order="99";close.style.marginLeft="4px";}else header.append(minimize);header.style.position="sticky";header.style.top="0";header.style.zIndex="2";header.style.background="var(--panel,#151920)";
    }

    panel.addEventListener(
      "pointerdown",
      () => raise(panel)
    );

    panel.addEventListener(
      "pointerup",
      () => remember(id, panel)
    );

    restore(id, panel);
  }

  function register(id, panelId, triggerId) {
    const panel = $(panelId);

    if (!panel) return;

    windows.set(id, {
      panel,
      trigger: triggerId ? $(triggerId) : null
    });

    decorate(id, panel);
  }

  function openWindow(id) {
    const item = windows.get(id);

    if (!item) return;

    const { panel, trigger } = item;

    if (panel.hidden) {
      if (trigger) {
        trigger.click();
      } else {
        panel.hidden = false;
      }

      restore(id, panel);
      raise(panel);
    } else {
      if (id === "tempo" && trigger) {
        trigger.click();
      } else {
        panel.hidden = true;
      }
    }

    syncTabs();
  }

  function syncTabs() {
    for (const [id, tab] of tabs) {
      const item = windows.get(id);

      tab.setAttribute(
        "aria-expanded",
        String(
          Boolean(item && !item.panel.hidden)
        )
      );
    }
  }

  function createWindow(id, title) {
    const panel = el("section", "a84-window");

    panel.id = "a84-" + id;
    panel.hidden = true;

    const header = el("header", "a84-header");

    header.append(
      el("strong", "", title),
      button("×", () => {
        panel.hidden = true;
        syncTabs();
      })
    );

    const body = el("div", "a84-body");

    panel.append(header, body);
    host.append(panel);

    windows.set(id, { panel, trigger: null });

    decorate(id, panel);

    return body;
  }

  function shortcut(body, label, id) {
    body.append(
      button(label, () => {const parent=body.closest(".a84-window");const target=windows.get(id);if(target&&target.panel.hidden){if(parent)parent.hidden=true;openWindow(id);}else if(target){raise(target.panel);syncTabs();}})
    );
  }

  function action(body, label, originalId) {
    const original = $(originalId);

    if (!original) return;

    body.append(
      button(label, () => original.click())
    );
  }

  function section(body, title) {
    const details = el("details");
    const summary = el("summary", "", title);
    const content = el("div", "a84-body");

    details.append(summary, content);
    body.append(details);

    return content;
  }

  function createMenus() {
    const sky = createWindow("ceu", "Céu");

    shortcut(sky, "Camadas astronômicas", "camadas");
    shortcut(sky, "Observatório", "observatorio");
    shortcut(sky, "Zodíaco e ciclos lunares", "tempo");

    const surface = createWindow(
      "superficie", "Superfície"
    );

    shortcut(surface, "Territórios e bandeiras", "territorio");
    shortcut(surface, "Camadas territoriais", "camadas");
    shortcut(surface, "Pesquisa universal", "pesquisa");
    const relief = createWindow("relevo", "Relevo e satélite");
    shortcut(surface, "Relevo 3D e satélite", "relevo");
    const nativeMesh = $("meshOn31")?.closest("details");
    if(nativeMesh){relief.append(nativeMesh);nativeMesh.open=true;}
    else relief.append(el("p","","Controles de relevo indisponíveis nesta versão."));
    shortcut(relief,"Base cartográfica e satélite","territorio");
    action(relief,"Alternar 2D / 3D","atlas3dToggle");
    relief.append(el("p","","ETOPO 2022 · altitude em metros · nível médio do mar como referência aproximada."));
    const hydro = createWindow("hidrografia","Hidrografia");
    shortcut(surface,"Hidrografia","hidrografia");
    const hp=$("atlasHydroPanel34");if(hp)hydro.append(hp);hydro.append(el("p","","Bacias e fluxo: ainda não integrados."));


    const atmosphere = createWindow(
      "atmosfera", "Atmosfera"
    );

    shortcut(
      atmosphere,
      "Iluminação e camadas",
      "camadas"
    );

    const reference = createWindow(
      "referencia", "Referência"
    );

    shortcut(
      reference,
      "Camadas estruturais",
      "camadas"
    );

    action(
      reference,
      "Alturas estruturais",
      "atlasHeightToggle"
    );

    const vision = createWindow("visao", "Visão");

    action(vision, "Alternar 2D / 3D", "atlas3dToggle");
    action(vision, "Câmera estrutural", "rfStructural");
    action(vision, "Primeira pessoa", "rfBack");
    action(vision, "Travar câmera", "cameraLock");
    action(vision, "Tela cheia", "btnFullscreen");

    shortcut(vision, "Pesquisa", "pesquisa");

    const config = createWindow(
      "config", "Configurações"
    );

    const appearance = section(
      config, "Aparência"
    );

    appearance.append(
      button("Ícones / nomes", () => {
        prefs.compact = !prefs.compact;
        applyPreferences();
      }),

      button("Tema claro / escuro", () => {
        prefs.theme =
          prefs.theme === "dark" ? "light" : "dark";

        applyPreferences();
      })
    );

    function range(label, key, min, max) {
      const row = el("label", "a83-control", label);
      const input = el("input");

      input.type = "range";
      input.min = min;
      input.max = max;
      input.value = prefs[key];

      input.oninput = () => {
        prefs[key] = Number(input.value);
        applyPreferences();
      };

      row.append(input);
      appearance.append(row);
    }

    range("Tamanho do texto", "font", 10, 20);
    range("Opacidade", "opacity", 60, 100);

    config.append(
      button("Restaurar interface", () => {
        prefs = { ...defaults, positions: {} };

        for (const { panel } of windows.values()) {
          for (const key of [
            "left", "top", "right",
            "width", "height"
          ]) {
            panel.style[key] = "";
          }
        }

        applyPreferences();
      })
    );

    const deep = createWindow(
      "profundezas", "Sheol"
    );

    deep.append(
      el("p", "a83-future", "Sheol — referência simbólica para as profundezas. Observações, evidências indiretas, modelos e hipóteses serão distinguidos; dados ausentes não serão inventados.")
    );

    const underground = createWindow(
      "subsolo", "Subsolo"
    );


    shortcut(underground,"Relevo e profundidade oceânica","relevo");
    const geology=createWindow("geologia","Geologia e águas subterrâneas");
    shortcut(underground,"Geologia e aquíferos","geologia");
    for(const [name,url,description] of [
      ["GLiM","https://doi.org/10.1029/2012GC004370","Litologia mundial"],
      ["WHYMAP","https://www.whymap.org/","Aquíferos e recursos subterrâneos"],
      ["SoilGrids","https://soilgrids.org/","Propriedades dos solos"],
      ["GeoSGB","https://geosgb.sgb.gov.br/","Geologia brasileira"]
    ]){
      const a=el("a","",name+" — "+description);a.href=url;a.target="_blank";a.rel="noopener";geology.append(a);
    }
    const geoPanel=document.getElementById("atlasGeology33");if(geoPanel)geology.prepend(geoPanel);geology.append(el("p","a83-future","Litologia superficial; aquíferos e profundidades ainda não integrados."));for(const link of geology.querySelectorAll("a")){link.style.color="inherit";link.style.textDecoration="underline";link.style.display="block";}

  }

  function cleanMode() {
    const active = host.classList.toggle(
      "a84-clean"
    );

    const b = $("a84-clean-button");

    if (b) {
      b.textContent = active ? "☰" : "◉";
    }
  }

  function init() {
    host = $("mapwrap");

    if (!host || $("atlas83")) return;

    root = el("nav");
    root.id = "atlas83";

    bar = el("div", "a83-bar");

    root.append(bar);
    host.append(root);

    register(
      "tempo", "timeOverlay", "mapTimeButton"
    );

    register(
      "pesquisa", "universalSearch", "mapSearchButton"
    );

    register(
      "territorio", "atlasVisualPanel"
    );

    register(
      "camadas", "atlasLayerPanel"
    );

    register(
      "observatorio", "rg5OpticalPanel"
    );

    createMenus();

    const groups = [
      ["profundezas", "◉", "Sheol"],
      ["subsolo", "▱", "Subsolo"],
      ["superficie", "◎", "Superfície"],
      ["atmosfera", "◒", "Atmosfera"],
      ["ceu", "✦", "Céu"],
      ["referencia", "✧", "Referência"],
      ["tempo", "◷", "Tempo"]
    ];

    for (const [id, icon, name] of groups) {
      const tab = button(
        "", () => openWindow(id), "a83-tab"
      );

      tab.dataset.level = id;
      tab.title = name;

      tab.append(
        el("span", "a83-icon", icon),
        el("span", "a83-name", name)
      );

      tabs.set(id, tab);
      bar.append(tab);
    }

    const tools = el("div", "a84-tools");

    const clean = button("◉", cleanMode);
    clean.id = "a84-clean-button";
    clean.title = "Modo de observação";

    const config = button(
      "⚙", () => openWindow("config")
    );

    config.title = "Configurações";

    const vision = button(
      "◈", () => openWindow("visao")
    );

    vision.title = "Visão";

    const search=button('⌕',()=>{const item=windows.get('pesquisa');if(item){item.trigger?.click();item.panel.hidden=false;raise(item.panel);syncTabs();}});search.title='Pesquisar no ATLAS';tools.append(search, clean, vision, config);
    host.append(tools);

    for (const event of [
      "pointerdown", "mousedown",
      "click", "dblclick", "wheel"
    ]) {
      root.addEventListener(
        event, e => e.stopPropagation()
      );

      tools.addEventListener(
        event, e => e.stopPropagation()
      );
    }

    for (const { panel } of windows.values()) {
      panel.addEventListener(
        "pointerdown",
        e => e.stopPropagation()
      );

      panel.addEventListener(
        "wheel",
        e => e.stopPropagation()
      );
    }

    const observer = new MutationObserver(syncTabs);

    for (const { panel } of windows.values()) {
      observer.observe(panel, {
        attributes: true,
        attributeFilter: ["hidden"]
      });
    }

    applyPreferences();
    syncTabs();

    window.atlasRevG84 = {
      version: "8.4",
      windows,
      openWindow
    };
  }

  if (document.readyState === "complete") {
    init();
  } else {
    window.addEventListener(
      "load", init, { once: true }
    );
  }
})();
