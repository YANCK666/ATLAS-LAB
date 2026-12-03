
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
    const b=button(id==="camadas"?"CAMADAS":label, () => {const parent=body.closest(".a84-window");const target=windows.get(id);if(target&&target.panel.hidden){if(parent)parent.hidden=true;openWindow(id);}else if(target){raise(target.panel);syncTabs();}}); if(id==="camadas"){b.innerHTML=icons.eyeoff+" CAMADAS";b.classList.add("atlas-shared");}body.append(b);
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

  const svgIcon=(body)=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
  const arrows=(open,diagonal=false)=>svgIcon('<g transform="'+(diagonal?'rotate(45 12 12)':'')+'">'+(open?'<path d="M12 2v7m-4-4 4 4 4-4M12 22v-7m-4 4 4-4 4 4"/>':'<path d="M12 9V2m-4 4 4-4 4 4M12 15v7m-4-4 4 4 4-4"/>')+'</g>');
  const icons={eyeoff:svgIcon('<path d="M3 3l18 18M2 12s4-7 10-7 10 7 10 7a18 18 0 0 1-4 4M14 19c-7 2-12-7-12-7"/>'),eye:svgIcon('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>'),search:svgIcon('<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>'),compass:svgIcon('<circle cx="12" cy="12" r="10"/><path d="m12 3-4 9h8Z" fill="#e35b60" stroke="none"/><path d="m12 21-4-9h8Z" fill="#ddd" stroke="none"/>'),gear:svgIcon('<path fill="#89939f" d="M9 2h6l1 4 4-1 3 5-3 2 3 2-3 5-4-1-1 4H9l-1-4-4 1-3-5 3-2-3-2 3-5 4 1Z"/><circle cx="12" cy="12" r="3" fill="#1b222c"/>')};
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

    for(const [mode,name] of [["ra","Olho de Rá · Superior"],["horus","Olho de Hórus · Terrestre"],["third","Terceiro Olho · Livre"]]){const b=button(name,()=>{window.AtlasPerspective.set(mode);syncTabs();});b.dataset.perspective=mode;vision.append(b);}
    vision.append(button("Centralizar visão",()=>window.AtlasPerspective.reset()));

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
    for(const id of ["subsolo","profundezas"]){const body=windows.get(id).panel.querySelector(".a84-body");shortcut(body,"CAMADAS","camadas");}

    const groups = [
      ["profundezas", "◉", "Sheol"],
      ["subsolo", "▱", "Subsolo"],
      ["superficie", "◎", "Superfície"],
      ["atmosfera", "◒", "Atmosfera"],
      ["ceu", "✦", "Céu"],
      ["referencia", "✧", "Referência"],
      ["tempo", "◷", "Tempo"],["visao","", "Perspectiva"]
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

      if(id==="visao"){tab.innerHTML=icons.eye;tab.setAttribute("aria-label","Perspectivas");}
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

    const search=button("",()=>openWindow("pesquisa"));search.innerHTML=icons.search;search.title="Pesquisa universal";search.style.color="#b8d1e5";
    const layers=button("",()=>openWindow("camadas"));layers.title="Camadas";layers.style.color="#e5d34c";
    const center=button("",()=>window.AtlasPerspective.reset());center.innerHTML=icons.compass;center.title="Centralizar visão";
    config.innerHTML=icons.gear;
    const full=$("btnFullscreen");full.style.color="#b298d9";
    function syncIcons(){layers.innerHTML=arrows(!windows.get("camadas").panel.hidden);full.innerHTML=arrows(Boolean(document.fullscreenElement),true);for(const b of host.querySelectorAll("[data-perspective]"))if(b.tagName==="BUTTON")b.setAttribute("aria-pressed",String(b.dataset.perspective===window.AtlasPerspective.mode));}
    document.addEventListener("fullscreenchange",syncIcons);
    new MutationObserver(syncIcons).observe(windows.get("camadas").panel,{attributes:true,attributeFilter:["hidden"]});
    tools.append(search,layers,center,$("cameraLock"),$("btnZoomIn"),$("btnZoomOut"),$("clockLockButton"),full,clean,config);
    syncIcons();
    const style=el("style");style.textContent="#mapwrap .map-controls{display:none!important} #mapwrap #rfBack,#mapwrap #rfStructural{display:none!important} #mapwrap .a84-tools button{display:flex;align-items:center;justify-content:center} #mapwrap .atlas-shared{color:#e5d34c!important;border-color:#e5d34c66!important;display:flex;align-items:center;justify-content:center;gap:6px} #mapwrap .a84-window[data-family] .a83-action:not(.atlas-shared){color:var(--family);border-color:color-mix(in srgb,var(--family) 35%,transparent)} #mapwrap button[data-perspective][aria-pressed=true]{outline:1px solid #b298d9}";document.head.append(style);
    for(const [id,color] of [["profundezas","#e35b60"],["subsolo","#db925b"],["superficie","#d8c36b"],["atmosfera","#78bc91"],["ceu","#779ce0"],["referencia","#b298d9"],["relevo","#d8c36b"],["hidrografia","#b9b58a"],["geologia","#db925b"]]){const p=windows.get(id)?.panel;if(p){p.dataset.family=id;p.style.setProperty("--family",color);}}
    const toolColors=["#b8d1e5","#e5d34c","#b7bec9","#b298d9","#aebac9","#aebac9","#b298d9","#b298d9","#aebac9","#89939f"];
    const toolNames=["Pesquisa universal","Camadas","Centralizar visão","Trava da câmera","Aproximar","Afastar","Trava do relógio","Tela cheia","Modo de observação","Configurações"];
    [...tools.children].forEach((b,i)=>{
      b.dataset.toolColor="true";b.style.setProperty("--tool-color",toolColors[i]);
      const sync=()=>{const label=b.title||toolNames[i];b.dataset.tooltip=label;b.setAttribute("aria-label",label);};
      sync();new MutationObserver(sync).observe(b,{attributes:true,attributeFilter:["title"]});
    });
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
