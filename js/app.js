/**
 * RiegoApp — Controlador Interactivo UI, Mapa Topográfico SVG y Bóveda Offline-First
 */

import {
  PIPE_CATALOG,
  EMITTER_CATALOG,
  CROP_CATALOG,
  DEFAULT_PROJECT_STATE
} from "./project-data.js";
import {
  runHydraulicSimulation,
  interpolateElevationM,
  generateEpanetInp
} from "./hydraulics-engine.js";

const STORAGE_KEY = "riegoapp_project_v2026";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_PROJECT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_PROJECT_STATE),
      ...parsed,
      valves: { ...structuredClone(DEFAULT_PROJECT_STATE.valves), ...(parsed.valves || {}) },
      layers: { ...structuredClone(DEFAULT_PROJECT_STATE.layers), ...(parsed.layers || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_PROJECT_STATE);
  }
}

let state = loadState();
let latestSim = runHydraulicSimulation(state);
let draggingValveId = null;
let toastTimer = null;

function saveState(actionCode, detailText) {
  if (actionCode) {
    const uid = `019412b${Math.floor(1000 + Math.random() * 8999)}-${Date.now().toString(16).slice(-4)}`;
    state.outboxQueue = [
      {
        id: uid,
        action: actionCode,
        detail: detailText,
        ts: state.offlineSimulated ? "Pendiente Sync (Offline)" : "Sincronizado Cloud"
      },
      ...(state.outboxQueue || []).slice(0, 14)
    ];
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar si el almacenamiento está restringido
  }
}

function showToast(msg) {
  const el = document.getElementById("status-toast");
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

/* ==========================================================================
   CONMUTADOR DE TEMA (Modern Web Guidance: <meta name="color-scheme">)
   ========================================================================== */

function getSystemScheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getRenderedScheme() {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const content = meta ? meta.content : "light dark";
  if (content === "dark" || content === "light") return content;
  return getSystemScheme();
}

function updateThemeButtonUI() {
  const current = getRenderedScheme();
  const btn = document.getElementById("theme-toggle-btn");
  const tag = document.getElementById("brand-mode-tag");
  if (!btn) return;
  if (current === "dark") {
    btn.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">wb_sunny</span><span>Modo Campo Solar</span>`;
    if (tag) tag.textContent = "GIS 3D PRO";
  } else {
    btn.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">dark_mode</span><span>Modo Estudio Oscuro</span>`;
    if (tag) tag.textContent = "Campo Solar";
  }
}

function toggleColorScheme() {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const sys = getSystemScheme();
  const current = getRenderedScheme();
  const target = current === "dark" ? "light" : "dark";

  if (target === sys) {
    try { localStorage.removeItem("color-scheme"); } catch {}
    meta.content = "light dark";
  } else {
    try { localStorage.setItem("color-scheme", target); } catch {}
    meta.content = target;
  }
  updateThemeButtonUI();
  renderAll();
}

/* ==========================================================================
   RENDERIZADO DEL LIENZO VECTORIAL TOPOGRÁFICO INTERACTIVO (SVG)
   ========================================================================== */

function renderParcelMap(sim) {
  const svg = document.getElementById("parcel-svg");
  if (!svg) return;

  const isDark = getRenderedScheme() === "dark";
  const v1 = state.valves.V1;
  const v2 = state.valves.V2;
  const pump = state.pumpNode;

  const contoursSvg = state.layers.contours
    ? `
      <g class="contours-layer">
        <path d="M -10 80 Q 190 40 390 95 T 690 70" fill="none" stroke="var(--map-contour)" stroke-width="1.3" stroke-dasharray="5 3" />
        <path d="M -10 165 Q 200 120 400 175 T 690 150" fill="none" stroke="var(--map-contour)" stroke-width="1.3" stroke-dasharray="5 3" />
        <path d="M -10 250 Q 210 210 410 260 T 690 235" fill="none" stroke="var(--map-contour)" stroke-width="1.3" stroke-dasharray="5 3" />
        <path d="M -10 335 Q 220 295 420 345 T 690 320" fill="none" stroke="var(--map-contour)" stroke-width="1.3" stroke-dasharray="5 3" />
        <text x="16" y="72" fill="var(--map-contour-text)" font-family="Source Code Pro, monospace" font-size="11" font-weight="600">962.0 m</text>
        <text x="16" y="157" fill="var(--map-contour-text)" font-family="Source Code Pro, monospace" font-size="11" font-weight="600">960.0 m</text>
        <text x="16" y="242" fill="var(--map-contour-text)" font-family="Source Code Pro, monospace" font-size="11" font-weight="600">958.4 m</text>
        <text x="16" y="328" fill="var(--map-contour-text)" font-family="Source Code Pro, monospace" font-size="11" font-weight="600">957.0 m</text>
      </g>`
    : "";

  const blocksSvg = sim.blocks
    .map((b) => {
      const isSelected = state.selectedBlockId === b.id;
      let fill, stroke, textFill;
      if (b.status === "warning") {
        fill = isDark ? "rgba(180, 83, 9, 0.28)" : "#FEF3C7";
        stroke = isDark ? "#FBBF24" : "#B45309";
        textFill = isDark ? "#FEF3C7" : "#78350F";
      } else if (b.id === "B-02") {
        fill = isDark ? "rgba(2, 132, 199, 0.24)" : "#E0F2FE";
        stroke = isDark ? "#38BDF8" : "#0284C7";
        textFill = isDark ? "#E0F2FE" : "#075985";
      } else {
        fill = isDark ? "rgba(11, 110, 91, 0.30)" : "#DCFCE7";
        stroke = isDark ? "#83D6BF" : "#15803D";
        textFill = isDark ? "#9AEDD5" : "#14532D";
      }

      const titleLabel =
        b.status === "warning"
          ? `${b.name} (Alerta Presión)`
          : `${b.name} (EU ${b.euPct}%)`;
      const subLabel =
        b.status === "warning"
          ? `${b.areaHa.toFixed(2)} ha · ${b.pMinMca} m.c.a. (Baja P)`
          : `${b.areaHa.toFixed(2)} ha · ${b.pMinMca} m.c.a. · ${b.flowLs} L/s`;

      return `
        <g class="parcel-group" data-block-id="${b.id}">
          <polygon
            class="parcel-poly"
            data-block-id="${b.id}"
            points="${b.points}"
            fill="${fill}"
            fill-opacity="${isSelected ? "0.88" : "0.72"}"
            stroke="${stroke}"
            stroke-width="${isSelected ? "3.2" : "2.1"}"
          />
          <text x="${b.labelPos.x}" y="${b.labelPos.y}" fill="${textFill}" font-family="Radio Canada Big, sans-serif" font-size="13.5" font-weight="700">${titleLabel}</text>
          <text x="${b.subPos.x}" y="${b.subPos.y}" fill="${textFill}" font-family="Source Code Pro, monospace" font-size="11" font-weight="600">${subLabel}</text>
        </g>`;
    })
    .join("");

  const tertiariesSvg = state.layers.tertiaries
    ? `<path d="M ${v1.x} ${v1.y} L 128 144 M ${v1.x} ${v1.y} L 566 144 M ${v2.x} ${v2.y} L 346 346" fill="none" stroke="var(--pipe-tertiary)" stroke-width="2.8" stroke-dasharray="6 4" />`
    : "";

  const mainlineSvg = state.layers.mainline
    ? `<path d="M ${pump.x} ${pump.y} L ${v2.x} ${v2.y} L ${v1.x} ${v1.y} L ${v1.x - 4} 58" fill="none" stroke="var(--pipe-main)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />`
    : "";

  const fertSvg =
    state.layers.fertigation && state.fertigationActive
      ? `<path d="M ${pump.x} ${pump.y} L 160 384 L 195 335" fill="none" stroke="var(--pipe-fert)" stroke-width="2.8" stroke-linecap="round" />`
      : "";

  const waypointsSvg = (state.gpsWaypoints || [])
    .map(
      (wp) => `
      <g transform="translate(${wp.x}, ${wp.y})">
        <circle cx="0" cy="0" r="15" fill="#0E7490" fill-opacity="0.18" stroke="#0E7490" stroke-width="1.4" />
        <circle cx="0" cy="0" r="5.5" fill="#0E7490" stroke="#FFFFFF" stroke-width="1.8" />
        <line x1="-20" y1="0" x2="-9" y2="0" stroke="#0E7490" stroke-width="1.4" />
        <line x1="9" y1="0" x2="20" y2="0" stroke="#0E7490" stroke-width="1.4" />
        <line x1="0" y1="-20" x2="0" y2="-9" stroke="#0E7490" stroke-width="1.4" />
        <line x1="0" y1="9" x2="0" y2="20" stroke="#0E7490" stroke-width="1.4" />
        <text x="14" y="-10" fill="#0E7490" font-family="Source Code Pro, monospace" font-size="10" font-weight="700">${wp.id} (${wp.elevM}m)</text>
      </g>`
    )
    .join("");

  const b3Status = sim.blocks[2].status;
  const v2Stroke = b3Status === "warning" ? (isDark ? "#FBBF24" : "#B45309") : "var(--pipe-main)";
  const pillBg = isDark ? "rgba(16, 20, 19, 0.88)" : "rgba(255, 255, 255, 0.92)";
  const pillStroke = isDark ? "#3E4945" : "#BEC9C4";
  const pillText = isDark ? "#E0E3E0" : "#181C1B";

  svg.innerHTML = `
    <defs>
      <pattern id="fieldGridUnified" width="34" height="34" patternUnits="userSpaceOnUse">
        <path d="M 34 0 L 0 0 0 34" fill="none" stroke="var(--map-grid)" stroke-width="0.85" />
      </pattern>
    </defs>
    <rect width="680" height="410" fill="url(#fieldGridUnified)" />
    ${contoursSvg}
    ${blocksSvg}
    ${tertiariesSvg}
    ${fertSvg}
    ${mainlineSvg}
    ${waypointsSvg}

    <!-- Cabezal de Bombeo -->
    <g>
      <circle cx="${pump.x}" cy="${pump.y}" r="9" fill="var(--pipe-main)" stroke="#FFFFFF" stroke-width="2" />
      <rect x="${pump.x + 12}" y="${pump.y - 10}" width="112" height="19" rx="4" fill="${pillBg}" stroke="${pillStroke}" />
      <text x="${pump.x + 18}" y="${pump.y + 3}" fill="var(--pipe-main)" font-family="Source Code Pro, monospace" font-size="10.5" font-weight="700">Cabezal (${state.pumpPressureMca}m)</text>
    </g>

    <!-- Nodo Válvula V1 (Arrastrable) -->
    <g class="valve-node" data-valve-id="V1">
      <circle class="valve-handle" data-valve-id="V1" cx="${v1.x}" cy="${v1.y}" r="9" fill="${isDark ? "#101413" : "#FFFFFF"}" stroke="var(--pipe-main)" stroke-width="2.8" />
      <rect x="${v1.x - 52}" y="${v1.y - 30}" width="104" height="18" rx="4" fill="${pillBg}" stroke="${pillStroke}" />
      <text x="${v1.x}" y="${v1.y - 17}" text-anchor="middle" fill="${pillText}" font-family="Source Code Pro, monospace" font-size="10.5" font-weight="700">V1 · ${sim.pValveV1Mca} m.c.a.</text>
    </g>

    <!-- Nodo Válvula V2 (Arrastrable) -->
    <g class="valve-node" data-valve-id="V2">
      <circle class="valve-handle" data-valve-id="V2" cx="${v2.x}" cy="${v2.y}" r="9" fill="${isDark ? "#101413" : "#FFFFFF"}" stroke="${v2Stroke}" stroke-width="2.8" />
      <rect x="${v2.x + 12}" y="${v2.y - 11}" width="112" height="18" rx="4" fill="${pillBg}" stroke="${v2Stroke}" />
      <text x="${v2.x + 18}" y="${v2.y + 2}" fill="${pillText}" font-family="Source Code Pro, monospace" font-size="10.5" font-weight="700">V2 · ${sim.pValveV2Mca} m.c.a.</text>
    </g>
  `;
}

/* ==========================================================================
   PERFIL PIEZOMÉTRICO LONGITUDINAL EN VIVO (Cota Terreno vs Línea Energía)
   ========================================================================== */

function renderPiezometricProfile(sim) {
  const svg = document.getElementById("piezometric-svg");
  if (!svg) return;

  const pts = sim.profilePoints;
  const minElev = 952;
  const maxElev = 986;
  const maxDist = Math.max(180, pts[pts.length - 1].distM);

  const mapX = (d) => 52 + (d / maxDist) * 695;
  const mapY = (elev) => 142 - ((elev - minElev) / (maxElev - minElev)) * 118;

  const terrainLine = pts.map((p) => `${mapX(p.distM).toFixed(1)},${mapY(p.zM).toFixed(1)}`).join(" ");
  const hglLine = pts.map((p) => `${mapX(p.distM).toFixed(1)},${mapY(p.hglM).toFixed(1)}`).join(" ");
  const terrainArea = `M ${mapX(0)},142 L ${pts.map((p) => `${mapX(p.distM).toFixed(1)} ${mapY(p.zM).toFixed(1)}`).join(" L ")} L ${mapX(maxDist)},142 Z`;

  const lastPt = pts[pts.length - 1];
  const lastX = mapX(lastPt.distM);
  const lastY = mapY(lastPt.hglM);
  const b3 = sim.blocks[2];
  const dotColor = b3.status === "warning" ? "#F59E0B" : "#10B981";

  svg.innerHTML = `
    <line x1="52" y1="24" x2="748" y2="24" stroke="var(--outline-variant)" stroke-opacity="0.45" stroke-width="1" />
    <line x1="52" y1="63" x2="748" y2="63" stroke="var(--outline-variant)" stroke-opacity="0.45" stroke-width="1" />
    <line x1="52" y1="102" x2="748" y2="102" stroke="var(--outline-variant)" stroke-opacity="0.45" stroke-width="1" />
    <line x1="52" y1="142" x2="748" y2="142" stroke="var(--outline)" stroke-width="1.2" />

    <text x="6" y="28" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">985 m</text>
    <text x="6" y="67" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">974 m</text>
    <text x="6" y="106" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">963 m</text>
    <text x="6" y="145" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">952 m</text>

    <path d="${terrainArea}" fill="var(--surface-container)" fill-opacity="0.75" />
    <polyline points="${terrainLine}" fill="none" stroke="var(--outline)" stroke-width="2.2" />
    <polyline points="${hglLine}" fill="none" stroke="var(--primary)" stroke-width="2.8" />

    ${pts
      .slice(2)
      .map(
        (p) => `
      <circle cx="${mapX(p.distM)}" cy="${mapY(p.hglM)}" r="4.5" fill="${p === lastPt ? dotColor : "var(--hydraulic)"}" stroke="#FFF" stroke-width="1.2" />`
      )
      .join("")}

    <text x="${Math.min(645, lastX - 88)}" y="${Math.max(18, lastY - 10)}" fill="var(--on-surface)" font-family="Source Code Pro, monospace" font-size="10.5" font-weight="700">B-03: ${b3.pMinMca} m.c.a.</text>

    <text x="52" y="160" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">0 m (Cabezal)</text>
    <text x="${mapX(pts[2].distM) - 24}" y="160" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">${pts[2].label}</text>
    <text x="${mapX(pts[3].distM) - 24}" y="160" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">${pts[3].label}</text>
    <text x="692" y="160" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">${maxDist} m</text>
  `;
}

/* ==========================================================================
   SINCRONIZACIÓN COMPLETA DE MÉTRICAS, PANELES Y MODALES
   ========================================================================== */

function renderAll() {
  latestSim = runHydraulicSimulation(state);
  const sim = latestSim;

  // Postura Responsive
  document.getElementById("app-shell").dataset.posture = state.viewPosture;
  document.querySelectorAll(".posture-btn").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.postureTarget === state.viewPosture));
  });

  // Telemetría Superior
  document.getElementById("climate-badge-text").textContent = `Clima FAO-56: ETc ${sim.etcMmDay} mm/día`;
  const syncBadge = document.getElementById("sync-status-btn");
  const pendingCount = (state.outboxQueue || []).filter((e) => e.ts.includes("Offline")).length;
  if (state.offlineSimulated) {
    syncBadge.classList.add("is-offline");
    syncBadge.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">cloud_off</span><span>Modo Sin Señal · ${pendingCount} en Cola</span>`;
  } else {
    syncBadge.classList.remove("is-offline");
    syncBadge.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">cloud_done</span><span>Offline-First · Sincronizado</span>`;
  }

  // Banner de herramienta activa en el mapa
  const banner = document.getElementById("map-mode-banner");
  if (state.toolMode === "gps-capture") {
    banner.hidden = false;
    banner.textContent = "Modo Captura RTK activo: toca cualquier punto del cuartel para registrar estaca GPS (±1.8 cm)";
  } else if (state.toolMode === "move-valve") {
    banner.hidden = false;
    banner.textContent = "Modo Ubicar Válvula activo: arrastra V1 o V2 sobre las curvas de nivel para recalcular presiones";
  } else {
    banner.hidden = true;
  }

  document.getElementById("btn-gps-capture").classList.toggle("is-active", state.toolMode === "gps-capture");
  document.getElementById("btn-move-valve").classList.toggle("is-active", state.toolMode === "move-valve");

  // KPIs Hidráulicos Principales
  const euEl = document.getElementById("kpi-eu");
  euEl.textContent = `EU ${sim.globalEuPct}%`;
  euEl.classList.toggle("is-good", sim.globalEuPct >= 90);

  document.getElementById("kpi-pressure").textContent = `${sim.pValveV1Mca} m.c.a.`;
  document.getElementById("kpi-flow").textContent = `${sim.totalFlowLs} L/s`;
  document.getElementById("kpi-velocity").textContent = `${sim.maxVelocityMs} m/s`;

  const hammerCard = document.getElementById("kpi-hammer-card");
  const hammerText = document.getElementById("kpi-hammer-text");
  hammerCard.classList.toggle("is-alert", !sim.hammerOk);
  hammerText.textContent = `Golpe de Ariete ΔH: +${sim.waterHammerDeltaHM} m (${sim.hammerOk ? "OK" : "Revisar PN"})`;

  // Sidebar Bloques de Riego
  const blockListEl = document.getElementById("sidebar-block-list");
  blockListEl.innerHTML = sim.blocks
    .map(
      (b) => `
      <button type="button" class="block-item ${state.selectedBlockId === b.id ? "is-selected" : ""} ${b.status === "warning" ? "is-warning" : ""}" data-select-block="${b.id}">
        <div style="display:flex;justify-content:space-between;font-weight:700;font-size:12.5px;">
          <span>${b.name} (${b.status === "warning" ? "Alerta Presión" : `EU ${b.euPct}%`})</span>
          <span class="tabular-nums">${b.areaHa} ha</span>
        </div>
        <div style="font-family:var(--font-mono);font-size:11px;margin-top:2px;" class="tabular-nums">
          P mín: ${b.pMinMca} m.c.a. · Q: ${b.flowLs} L/s · hf: ${b.hfLateralM} m
        </div>
      </button>`
    )
    .join("");

  // Estado de Botones de Capas GIS
  document.querySelectorAll("[data-layer-toggle]").forEach((btn) => {
    const key = btn.dataset.layerToggle;
    const on = Boolean(state.layers[key]);
    btn.setAttribute("aria-pressed", String(on));
    const icon = btn.querySelector(".layer-vis-icon");
    if (icon) icon.textContent = on ? "visibility" : "visibility_off";
  });

  // Valores de Controles Interactivos Derecha
  document.getElementById("select-pipe").value = state.pipeId;
  document.getElementById("meta-pipe").textContent = `${sim.pipe.spec} · DI ${sim.pipe.innerMm} mm · a=${sim.pipe.waveCelerityMs} m/s`;

  document.getElementById("select-emitter").value = state.emitterId;
  document.getElementById("meta-emitter").textContent = `${sim.emitter.spec} · x=${sim.emitter.exponentX} · CV=${sim.emitter.cvMfg}`;

  document.getElementById("select-crop").value = state.cropId;
  document.getElementById("meta-crop").textContent = `Kc=${sim.crop.kcPeak} · Turno: ${sim.irrigationHoursDay} h/día · ${sim.specificEnergyKwhM3} kWh/m³`;

  document.getElementById("range-temp").value = state.waterTempC;
  document.getElementById("label-temp-val").textContent = `${Number(state.waterTempC).toFixed(1)} °C`;
  document.getElementById("meta-viscosity").textContent = `ν = ${(sim.viscosityNu * 1e6).toFixed(3)} mm²/s · Re = ${sim.reynoldsMain.toLocaleString("es-CL")}`;

  document.getElementById("range-pump").value = state.pumpPressureMca;
  document.getElementById("label-pump-val").textContent = `${Number(state.pumpPressureMca).toFixed(1)} m.c.a.`;

  const fertCheck = document.getElementById("check-fertigation");
  fertCheck.checked = state.fertigationActive;
  document.getElementById("label-fert-status").textContent = state.fertigationActive ? "Venturi Activo (+3.5% ν)" : "Solo Agua Limpia";

  // Botón inteligente de Auto-Optimización si hay alerta en B-03
  const hasAnyWarning = sim.blocks.some((b) => b.status === "warning");
  const optBanner = document.getElementById("auto-optimize-box");
  optBanner.hidden = !hasAnyWarning;

  // Resaltado contextual según paso del Wizard de 4 Pasos
  document.getElementById("ctrl-box-pump").classList.toggle("is-highlighted", state.activeStep === "step-1");
  document.getElementById("ctrl-box-crop").classList.toggle("is-highlighted", state.activeStep === "step-2");
  document.getElementById("ctrl-box-emitter").classList.toggle("is-highlighted", state.activeStep === "step-2");
  document.getElementById("ctrl-box-pipe").classList.toggle("is-highlighted", state.activeStep === "step-3");
  document.getElementById("bom-card").classList.toggle("is-highlighted", state.activeStep === "step-4");

  const stepHint = {
    "step-1": "Paso 1 (Terreno 3D): Captura estacas RTK en el mapa o ajusta la presión/cota del cabezal.",
    "step-2": "Paso 2 (Cultivo y Emisor): Configura especie, gotero autocompensado, temperatura y fertirriego.",
    "step-3": "Paso 3 (Trazado de Red): Selecciona matriz PVC-O/HDPE y arrastra las válvulas V1/V2 sobre las curvas.",
    "step-4": "Paso 4 (Simulación EPANET y BOM): Revisa convergencia Darcy-Weisbach, perfil piezométrico y exporta PDF o .INP."
  };
  document.getElementById("wizard-step-hint").textContent = stepHint[state.activeStep] || "";

  // Tarjeta BOM Presupuesto para Agricultor
  document.getElementById("bom-total-badge").textContent = `Presupuesto BOM: $${sim.bom.totalBomUsd.toLocaleString("en-US")} USD`;
  document.getElementById("bom-row-pipe-name").textContent = `Tubería ${sim.pipe.shortName} Ø${sim.pipe.nominalMm} (${sim.bom.mainlineMeters} m)`;
  document.getElementById("bom-row-pipe-cost").textContent = `$${sim.bom.costMainlineUsd.toLocaleString("en-US")} USD`;
  document.getElementById("bom-row-lat-name").textContent = `Lateral ${sim.emitter.shortName} (${sim.bom.lateralMeters.toLocaleString("en-US")} m)`;
  document.getElementById("bom-row-lat-cost").textContent = `$${sim.bom.costLateralsUsd.toLocaleString("en-US")} USD`;
  document.getElementById("bom-row-valves-name").textContent = state.fertigationActive
    ? "Válvulas Hidráulicas + Fitting + Venturi"
    : "Válvulas Hidráulicas + Fitting Cabezal";
  document.getElementById("bom-row-valves-cost").textContent = `$${sim.bom.costValvesFittingsUsd.toLocaleString("en-US")} USD`;

  renderParcelMap(sim);
  renderPiezometricProfile(sim);
}

/* ==========================================================================
   INTERACCIÓN PUNTERO / TÁCTIL EN EL MAPA SVG (Arrastre V1/V2 + Captura RTK)
   ========================================================================== */

function clientToSvgCoords(svg, clientX, clientY) {
  const rect = svg.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * 680;
  const y = ((clientY - rect.top) / rect.height) * 410;
  return {
    x: Math.round(Math.max(24, Math.min(656, x))),
    y: Math.round(Math.max(28, Math.min(392, y)))
  };
}

function bindMapInteractions() {
  const svg = document.getElementById("parcel-svg");
  if (!svg) return;

  svg.addEventListener("pointerdown", (e) => {
    const valveEl = e.target.closest("[data-valve-id]");
    if (valveEl) {
      draggingValveId = valveEl.dataset.valveId;
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }

    if (state.toolMode === "gps-capture") {
      const pt = clientToSvgCoords(svg, e.clientX, e.clientY);
      const z = interpolateElevationM(pt.x, pt.y);
      const nextIdx = (state.gpsWaypoints?.length || 0) + 1;
      const wpId = `RTK-0${nextIdx}`;
      state.gpsWaypoints.push({ id: wpId, x: pt.x, y: pt.y, elevM: z, accCm: 1.8 });
      state.toolMode = "inspect";
      saveState("CAPTURE_GNSS_RTK", `Punto ${wpId} registrado en cota ${z} m (±1.8 cm)`);
      renderAll();
      showToast(`Punto ${wpId} capturado en terreno: Cota ${z} m.s.n.m. (RTK ±1.8 cm)`);
      return;
    }

    if (state.toolMode === "move-valve") {
      const pt = clientToSvgCoords(svg, e.clientX, e.clientY);
      const targetId = pt.y < 185 ? "V1" : "V2";
      state.valves[targetId] = { id: targetId, x: pt.x, y: pt.y };
      const z = interpolateElevationM(pt.x, pt.y);
      state.toolMode = "inspect";
      saveState("MOVE_VALVE_NODE", `Válvula ${targetId} reubicada a cota ${z} m`);
      renderAll();
      showToast(`Válvula ${targetId} ubicada en cota ${z} m — Red recalculada con EPANET 2.2`);
      return;
    }

    const blockEl = e.target.closest("[data-block-id]");
    if (blockEl) {
      state.selectedBlockId = blockEl.dataset.blockId;
      renderAll();
    }
  });

  svg.addEventListener("pointermove", (e) => {
    if (!draggingValveId) return;
    const pt = clientToSvgCoords(svg, e.clientX, e.clientY);
    state.valves[draggingValveId] = { id: draggingValveId, x: pt.x, y: pt.y };
    renderAll();
  });

  const endDrag = () => {
    if (!draggingValveId) return;
    const v = state.valves[draggingValveId];
    const z = interpolateElevationM(v.x, v.y);
    saveState("DRAG_VALVE_3D", `Válvula ${draggingValveId} ajustada en cota ${z} m`);
    showToast(`Válvula ${draggingValveId} actualizada (Cota ${z} m) · EU ${latestSim.globalEuPct}%`);
    draggingValveId = null;
  };

  svg.addEventListener("pointerup", endDrag);
  svg.addEventListener("pointercancel", endDrag);
}

/* ==========================================================================
   MODALES NATIVOS <dialog>, COTIZACIÓN PDF Y DESCARGA EPANET .INP / GEOJSON
   ========================================================================== */

function setupDialogLightDismissFallback() {
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener("pointerdown", (e) => { pressedOutside = outside(e, dialog); });
      dialog.addEventListener("pointerup", (e) => {
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    }
  }
}

function openQuoteModal() {
  const sim = latestSim;
  const body = document.getElementById("quote-modal-body");
  body.innerHTML = `
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;background:var(--surface-low);padding:12px;border-radius:10px;border:1px solid var(--outline-variant);">
      <div>
        <strong>Proyecto:</strong> ${state.projectName}<br>
        <strong>Superficie &amp; Cultivo:</strong> ${state.totalAreaHa} ha · ${sim.crop.name} (ETc ${sim.etcMmDay} mm/día)
      </div>
      <div class="tabular-nums" style="text-align:right;">
        <strong>Motor:</strong> EPANET 2.2 PDA + Darcy-Weisbach (${state.waterTempC} °C)<br>
        <strong>Uniformidad Global:</strong> <span style="color:var(--success);font-weight:700;">EU ${sim.globalEuPct}%</span> · Ariete +${sim.waterHammerDeltaHM} m
      </div>
    </div>

    <table class="quote-table tabular-nums">
      <thead>
        <tr>
          <th>Ítem / Especificación Técnica</th>
          <th>Cantidad</th>
          <th>Subtotal (USD)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Tubería Matriz ${sim.pipe.label}</td>
          <td>${sim.bom.mainlineMeters} m</td>
          <td>$${sim.bom.costMainlineUsd.toLocaleString("en-US")} USD</td>
        </tr>
        <tr>
          <td>Línea de Riego ${sim.emitter.label}</td>
          <td>${sim.bom.lateralMeters.toLocaleString("en-US")} m</td>
          <td>$${sim.bom.costLateralsUsd.toLocaleString("en-US")} USD</td>
        </tr>
        <tr>
          <td>${state.fertigationActive ? "Válvulas Hidráulicas 3\" + Inyector Venturi + Fittings PN16" : "Válvulas Hidráulicas 3\" + Fittings Cabezal PN16"}</td>
          <td>1 gl</td>
          <td>$${sim.bom.costValvesFittingsUsd.toLocaleString("en-US")} USD</td>
        </tr>
        <tr style="font-weight:700;font-size:14px;background:var(--surface-low);">
          <td colspan="2">TOTAL PRESUPUESTO MATERIALES (BOM)</td>
          <td>$${sim.bom.totalBomUsd.toLocaleString("en-US")} USD</td>
        </tr>
      </tbody>
    </table>

    <div style="font-size:12px;color:var(--on-surface-variant);">
      <strong>Diagnóstico por Sector:</strong>
      ${sim.blocks.map((b) => `${b.name}: ${b.pMinMca} m.c.a. (EU ${b.euPct}%, ${b.flowLs} L/s)`).join(" · ")}
      · Huella Energética: <code>${sim.specificEnergyKwhM3} kWh/m³</code> (f=${sim.frictionFactorF}, Re=${sim.reynoldsMain.toLocaleString("es-CL")}).
    </div>
  `;
  document.getElementById("quote-dialog").showModal();
}

function openOutboxModal() {
  const list = document.getElementById("outbox-list-body");
  list.innerHTML = (state.outboxQueue || [])
    .map(
      (ev) => `
      <tr>
        <td style="font-family:var(--font-mono);font-size:11px;">${ev.id}</td>
        <td><strong>${ev.action}</strong><br><span style="color:var(--on-surface-variant);">${ev.detail}</span></td>
        <td><span class="badge-pill" style="font-size:11px;background:${ev.ts.includes("Offline") ? "var(--warning-container)" : "var(--success-container)"};color:${ev.ts.includes("Offline") ? "var(--on-warning-container)" : "var(--on-success-container)"};">${ev.ts}</span></td>
      </tr>`
    )
    .join("");
  document.getElementById("check-simulate-offline").checked = state.offlineSimulated;
  document.getElementById("outbox-dialog").showModal();
}

function downloadTextFile(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportGeoJson() {
  const features = latestSim.blocks.map((b) => ({
    type: "Feature",
    properties: {
      id: b.id,
      area_ha: b.areaHa,
      eu_pct: b.euPct,
      pressure_min_mca: b.pMinMca,
      flow_ls: b.flowLs,
      status: b.status
    },
    geometry: {
      type: "Polygon",
      coordinates: [
        b.points.split(" ").map((pair) => {
          const [px, py] = pair.split(",").map(Number);
          return [-71.254 + px * 0.000012, -32.892 - py * 0.000012];
        })
      ]
    }
  }));
  downloadTextFile(
    "RiegoApp_Cuartel_Paltos_01.geojson",
    JSON.stringify({ type: "FeatureCollection", features }, null, 2),
    "application/geo+json"
  );
  showToast("Archivo GeoJSON georreferenciado exportado exitosamente");
}

/* ==========================================================================
   INICIALIZACIÓN GENERAL Y EVENTOS ACCESIBLES
   ========================================================================== */

function populateSelects() {
  const fill = (id, items, getLabel) => {
    const sel = document.getElementById(id);
    sel.innerHTML = items.map((it) => `<option value="${it.id}">${getLabel(it)}</option>`).join("");
  };
  fill("select-pipe", PIPE_CATALOG, (p) => p.label);
  fill("select-emitter", EMITTER_CATALOG, (e) => e.label);
  fill("select-crop", CROP_CATALOG, (c) => `${c.name} (${c.rowSpacingM}×${c.plantSpacingM} m)`);
}

function bindEvents() {
  document.getElementById("theme-toggle-btn").addEventListener("click", toggleColorScheme);
  window.addEventListener("storage", (e) => {
    if (e.key === "color-scheme") {
      document.querySelector('meta[name="color-scheme"]').content = e.newValue ?? "light dark";
      updateThemeButtonUI();
      renderAll();
    }
  });

  // Tabs accesibles del Wizard (Selección sigue al foco + flechas teclado)
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const selectTab = (tab, moveFocus = false) => {
    state.activeStep = tab.dataset.step;
    tabs.forEach((t) => {
      const sel = t === tab;
      t.setAttribute("aria-selected", String(sel));
      t.tabIndex = sel ? 0 : -1;
    });
    if (moveFocus) tab.focus();
    tab.scrollIntoView({ block: "nearest", inline: "nearest" });
    saveState();
    renderAll();
  };

  tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => selectTab(tab, false));
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const nextIdx = (idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        selectTab(tabs[nextIdx], true);
      }
    });
  });

  // Conmutador de Postura Responsive (Auto / Móvil / Guiado / Estudio GIS)
  document.querySelectorAll(".posture-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.viewPosture = btn.dataset.postureTarget;
      if (state.viewPosture === "studio" && getRenderedScheme() !== "dark") {
        toggleColorScheme();
      }
      saveState();
      renderAll();
    });
  });

  // Controles Hidráulicos en Tiempo Real
  document.getElementById("select-pipe").addEventListener("change", (e) => {
    state.pipeId = e.target.value;
    saveState("UPDATE_MAIN_PIPE", `Matriz cambiada a ${state.pipeId}`);
    renderAll();
  });

  document.getElementById("select-emitter").addEventListener("change", (e) => {
    state.emitterId = e.target.value;
    saveState("UPDATE_EMITTER", `Emisor cambiado a ${state.emitterId}`);
    renderAll();
  });

  document.getElementById("select-crop").addEventListener("change", (e) => {
    state.cropId = e.target.value;
    saveState("UPDATE_CROP_FAO56", `Cultivo actualizado a ${state.cropId}`);
    renderAll();
  });

  document.getElementById("range-temp").addEventListener("input", (e) => {
    state.waterTempC = Number(e.target.value);
    renderAll();
  });
  document.getElementById("range-temp").addEventListener("change", () => {
    saveState("THERMAL_VISCOSITY", `Temperatura ajustada a ${state.waterTempC} °C`);
  });

  document.getElementById("range-pump").addEventListener("input", (e) => {
    state.pumpPressureMca = Number(e.target.value);
    renderAll();
  });
  document.getElementById("range-pump").addEventListener("change", () => {
    saveState("UPDATE_PUMP_HEAD", `Presión cabezal ajustada a ${state.pumpPressureMca} m.c.a.`);
  });

  document.getElementById("check-fertigation").addEventListener("change", (e) => {
    state.fertigationActive = e.target.checked;
    saveState("TOGGLE_VENTURI", `Fertirriego ${state.fertigationActive ? "activado" : "desactivado"}`);
    renderAll();
  });

  // Auto-Optimizar Red (Resuelve Alerta de B-03 automáticamente)
  document.getElementById("btn-auto-optimize").addEventListener("click", () => {
    state.pipeId = "pvco-110";
    state.pumpPressureMca = 26.2;
    saveState("AUTO_OPTIMIZE_EPANET", "Solver optimizó matriz a PVC-O Ø110 mm y cabezal a 26.2 m.c.a.");
    renderAll();
    showToast("Red optimizada: Bloque B-03 estabilizado en rango óptimo (EU ≥ 97%)");
  });

  // Botón restaurar escenario base
  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    state = structuredClone(DEFAULT_PROJECT_STATE);
    saveState("RESET_BASELINE", "Escenario base Fundo San José restaurado");
    renderAll();
    showToast("Escenario base del informe restaurado");
  });

  // Capas GIS
  document.querySelectorAll("[data-layer-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.layerToggle;
      state.layers[k] = !state.layers[k];
      saveState();
      renderAll();
    });
  });

  document.getElementById("btn-toggle-layers-drawer").addEventListener("click", () => {
    document.getElementById("gis-sidebar").classList.toggle("is-drawer-open");
  });

  // Selección de bloque desde sidebar
  document.getElementById("sidebar-block-list").addEventListener("click", (e) => {
    const item = e.target.closest("[data-select-block]");
    if (!item) return;
    state.selectedBlockId = item.dataset.selectBlock;
    renderAll();
  });

  // Herramientas de Campo (+ Capturar GPS / Ubicar Válvula / Simular)
  document.getElementById("btn-gps-capture").addEventListener("click", () => {
    state.toolMode = state.toolMode === "gps-capture" ? "inspect" : "gps-capture";
    renderAll();
  });

  document.getElementById("btn-move-valve").addEventListener("click", () => {
    state.toolMode = state.toolMode === "move-valve" ? "inspect" : "move-valve";
    renderAll();
  });

  const triggerSimFeedback = () => {
    saveState("RUN_EPANET_22_PDA", `Convergencia Darcy-Weisbach OK: EU ${latestSim.globalEuPct}%, Q=${latestSim.totalFlowLs} L/s`);
    renderAll();
    showToast(`Simulación EPANET 2.2 convergente · EU ${latestSim.globalEuPct}% · BOM $${latestSim.bom.totalBomUsd} USD`);
  };
  document.getElementById("btn-run-epanet").addEventListener("click", triggerSimFeedback);

  // Modales y Exportaciones
  document.getElementById("btn-export-pdf-top").addEventListener("click", openQuoteModal);
  document.getElementById("btn-export-pdf-bom").addEventListener("click", openQuoteModal);
  document.getElementById("btn-print-quote").addEventListener("click", () => window.print());
  document.getElementById("btn-download-inp").addEventListener("click", () => {
    const inp = generateEpanetInp(state, latestSim);
    downloadTextFile("RiegoApp_Fundo_San_Jose_EPANET22.inp", inp);
    showToast("Modelo hidráulico .INP (EPANET 2.2) descargado");
  });
  document.getElementById("btn-download-geojson").addEventListener("click", exportGeoJson);

  // Modal Offline-First Outbox
  document.getElementById("sync-status-btn").addEventListener("click", openOutboxModal);
  document.getElementById("check-simulate-offline").addEventListener("change", (e) => {
    state.offlineSimulated = e.target.checked;
    saveState(
      state.offlineSimulated ? "ENTER_RURAL_OFFLINE" : "RESTORE_4G_SYNC",
      state.offlineSimulated ? "Operando 100% en borde sin señal celular" : "Conexión rural restablecida"
    );
    renderAll();
    openOutboxModal();
  });
  document.getElementById("btn-sync-now").addEventListener("click", () => {
    state.offlineSimulated = false;
    state.outboxQueue = (state.outboxQueue || []).map((ev) => ({ ...ev, ts: "Sincronizado Cloud" }));
    saveState("DELTA_SYNC_POSTGIS", "Cola diferencial sincronizada con PostgreSQL/PostGIS");
    renderAll();
    openOutboxModal();
    showToast("Deltas sincronizados con PostGIS Cloud sin conflictos");
  });
}

// Arranque
populateSelects();
updateThemeButtonUI();
bindMapInteractions();
bindEvents();
setupDialogLightDismissFallback();
renderAll();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
