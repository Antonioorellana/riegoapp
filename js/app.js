/**
 * RiegoApp v2.0 — Controlador Completo de Ingeniería CAD/GIS, Variables Abiertas y Tabla de Bloques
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
import {
  parseCadOrGisFile,
  parseAsciiDxf,
  applyCadToProjectState,
  exportProjectToDxf,
  generateSampleAutocadDxf,
  computePolygonAreaSqUnits
} from "./cad-importer.js";

const STORAGE_KEY = "riegoapp_project_v2_open";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...structuredClone(DEFAULT_PROJECT_STATE), postureSchema: "v2.1" };
    const parsed = JSON.parse(raw);
    const base = structuredClone(DEFAULT_PROJECT_STATE);
    // Desbloquear usuarios que habían quedado atrapados en vista "mobile" en v2.0
    let safePosture = parsed.postureSchema === "v2.1" ? (parsed.viewPosture || "auto") : "auto";
    if (safePosture === "guided") safePosture = "tablet";
    if (!["auto", "mobile", "tablet", "studio"].includes(safePosture)) safePosture = "auto";
    return {
      ...base,
      ...parsed,
      viewPosture: safePosture,
      postureSchema: "v2.1",
      pipeParams: { ...base.pipeParams, ...(parsed.pipeParams || {}) },
      emitterParams: { ...base.emitterParams, ...(parsed.emitterParams || {}) },
      cropParams: { ...base.cropParams, ...(parsed.cropParams || {}) },
      valves: { ...base.valves, ...(parsed.valves || {}) },
      layers: { ...base.layers, ...(parsed.layers || {}) }
    };
  } catch {
    return { ...structuredClone(DEFAULT_PROJECT_STATE), postureSchema: "v2.1" };
  }
}

let state = loadState();
let latestSim = runHydraulicSimulation(state);
let draggingNode = null; // { type: 'valve'|'pump', id }
let isPanning = false;
let panStart = { x: 0, y: 0, vx: 0, vy: 0 };
let viewBox = { x: 0, y: 0, w: 680, h: 410 };
let drawingVertices = []; // Vértices al dibujar un nuevo bloque poligonal en el lienzo
let pendingParsedCad = null;
let toastTimer = null;

function saveState(actionCode, detailText) {
  if (actionCode) {
    const uid = `019413c${Math.floor(1000 + Math.random() * 8999)}-${Date.now().toString(16).slice(-4)}`;
    state.outboxQueue = [
      {
        id: uid,
        action: actionCode,
        detail: detailText,
        ts: state.offlineSimulated ? "Pendiente Sync (Offline)" : "Sincronizado Cloud"
      },
      ...(state.outboxQueue || []).slice(0, 18)
    ];
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

function showToast(msg) {
  const el = document.getElementById("status-toast");
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3400);
}

/* ==========================================================================
   TEMA CLARO / OSCURO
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
  if (!btn) return;
  if (current === "dark") {
    btn.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">wb_sunny</span><span>Campo Solar</span>`;
  } else {
    btn.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">dark_mode</span><span>Modo Oscuro</span>`;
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
   LIENZO CAD/GIS VECTORIAL CON CAPAS DWG/DXF, DIBUJO DE POLÍGONOS Y ZOOM/PAN
   ========================================================================== */

function applyViewBox() {
  const svg = document.getElementById("parcel-svg");
  if (svg) {
    svg.setAttribute("viewBox", `${viewBox.x.toFixed(1)} ${viewBox.y.toFixed(1)} ${viewBox.w.toFixed(1)} ${viewBox.h.toFixed(1)}`);
  }
}

function renderParcelMap(sim) {
  const svg = document.getElementById("parcel-svg");
  if (!svg) return;
  applyViewBox();

  const isDark = getRenderedScheme() === "dark";
  const v1 = state.valves.V1;
  const v2 = state.valves.V2;
  const pump = state.pumpNode;
  const overlay = state.cadOverlay;

  // 1. Curvas de Nivel (importadas del CAD o sintéticas base)
  let contoursSvg = "";
  if (state.layers.contours) {
    if (overlay?.contours?.length) {
      contoursSvg = overlay.contours
        .map(
          (c) => `
          <path d="${c.path}" fill="none" stroke="var(--map-contour)" stroke-width="1.2" stroke-dasharray="5 3" />
          ${c.labelPt ? `<text x="${c.labelPt.x + 4}" y="${c.labelPt.y - 3}" fill="var(--map-contour-text)" font-family="Source Code Pro, monospace" font-size="10">${c.elevM} m</text>` : ""}`
        )
        .join("");
    } else {
      const zBase = Number(pump.elevM) || 956.8;
      contoursSvg = `
        <g class="contours-layer">
          <path d="M -10 80 Q 190 40 390 95 T 690 70" fill="none" stroke="var(--map-contour)" stroke-width="1.3" stroke-dasharray="5 3" />
          <path d="M -10 165 Q 200 120 400 175 T 690 150" fill="none" stroke="var(--map-contour)" stroke-width="1.3" stroke-dasharray="5 3" />
          <path d="M -10 250 Q 210 210 410 260 T 690 235" fill="none" stroke="var(--map-contour)" stroke-width="1.3" stroke-dasharray="5 3" />
          <path d="M -10 335 Q 220 295 420 345 T 690 320" fill="none" stroke="var(--map-contour)" stroke-width="1.3" stroke-dasharray="5 3" />
          <text x="16" y="72" fill="var(--map-contour-text)" font-family="Source Code Pro, monospace" font-size="10.5" font-weight="600">${(zBase + 5.2).toFixed(1)} m</text>
          <text x="16" y="157" fill="var(--map-contour-text)" font-family="Source Code Pro, monospace" font-size="10.5" font-weight="600">${(zBase + 3.2).toFixed(1)} m</text>
          <text x="16" y="242" fill="var(--map-contour-text)" font-family="Source Code Pro, monospace" font-size="10.5" font-weight="600">${(zBase + 1.6).toFixed(1)} m</text>
          <text x="16" y="328" fill="var(--map-contour-text)" font-family="Source Code Pro, monospace" font-size="10.5" font-weight="600">${(zBase + 0.2).toFixed(1)} m</text>
        </g>`;
    }
  }

  // 2. Geometrías de Referencia del Archivo AutoCAD (.DWG / .DXF)
  let cadRefSvg = "";
  if (state.layers.cadReference && overlay) {
    const refs = (overlay.references || [])
      .map((r) => `<path d="${r.path}" fill="none" stroke="${isDark ? "#A78BFA" : "#6D28D9"}" stroke-opacity="0.55" stroke-width="1.2" />`)
      .join("");
    const txts = (overlay.texts || [])
      .map((t) => `<text x="${t.x}" y="${t.y}" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="9">${t.text.replace(/[<>&]/g, "")}</text>`)
      .join("");
    cadRefSvg = `<g class="cad-ref-layer">${refs}${txts}</g>`;
  }

  // 3. Bloques de Riego
  const blocksSvg = sim.blocks
    .map((b, i) => {
      const isSelected = state.selectedBlockId === b.id;
      let fill, stroke, textFill;
      if (b.status === "warning") {
        fill = isDark ? "rgba(180, 83, 9, 0.28)" : "#FEF3C7";
        stroke = isDark ? "#FBBF24" : "#B45309";
        textFill = isDark ? "#FEF3C7" : "#78350F";
      } else if (i % 2 === 1) {
        fill = isDark ? "rgba(2, 132, 199, 0.24)" : "#E0F2FE";
        stroke = isDark ? "#38BDF8" : "#0284C7";
        textFill = isDark ? "#E0F2FE" : "#075985";
      } else {
        fill = isDark ? "rgba(11, 110, 91, 0.30)" : "#DCFCE7";
        stroke = isDark ? "#83D6BF" : "#15803D";
        textFill = isDark ? "#9AEDD5" : "#14532D";
      }

      const safeTitle = `${b.name} (${b.status === "warning" ? "Alerta P" : `EU ${b.euPct}%`})`.replace(/[<>&]/g, "");
      const safeSub = `${b.areaHa} ha · ${b.pMinMca} mca · ${b.flowLs} L/s`;
      const lx = b.labelPos?.x ?? 140;
      const ly = b.labelPos?.y ?? 140;

      return `
        <g class="parcel-group" data-block-id="${b.id}">
          <polygon
            class="parcel-poly"
            data-block-id="${b.id}"
            points="${b.points}"
            fill="${fill}"
            fill-opacity="${isSelected ? "0.88" : "0.70"}"
            stroke="${stroke}"
            stroke-width="${isSelected ? "3.2" : "2.0"}"
          />
          <text x="${lx}" y="${ly}" fill="${textFill}" font-family="Radio Canada Big, sans-serif" font-size="12.5" font-weight="700">${safeTitle}</text>
          <text x="${lx}" y="${ly + 16}" fill="${textFill}" font-family="Source Code Pro, monospace" font-size="10.5" font-weight="600">${safeSub}</text>
        </g>`;
    })
    .join("");

  // 4. Tuberías Terciarias y Matriz (conectadas a los bloques reales + trazos CAD)
  let tertiariesSvg = "";
  if (state.layers.tertiaries) {
    const cadTerc = (overlay?.tertiaries || [])
      .map((t) => `<path d="${t.path}" fill="none" stroke="var(--pipe-tertiary)" stroke-width="2.6" stroke-dasharray="6 4" />`)
      .join("");
    const autoTerc = sim.blocks
      .map((b) => {
        const vNode = b.valveId === "V2" ? v2 : v1;
        const cx = (b.labelPos?.x ?? 200) + 35;
        const cy = (b.labelPos?.y ?? 160) + 5;
        return `<line x1="${vNode.x}" y1="${vNode.y}" x2="${cx}" y2="${cy}" stroke="var(--pipe-tertiary)" stroke-width="2.4" stroke-dasharray="6 4" />`;
      })
      .join("");
    tertiariesSvg = cadTerc + autoTerc;
  }

  let mainlineSvg = "";
  if (state.layers.mainline) {
    const cadMain = (overlay?.mainlines || [])
      .map((m) => `<path d="${m.path}" fill="none" stroke="var(--pipe-main)" stroke-width="4.5" stroke-linecap="round" />`)
      .join("");
    mainlineSvg =
      cadMain +
      `<path d="M ${pump.x} ${pump.y} L ${v2.x} ${v2.y} L ${v1.x} ${v1.y}" fill="none" stroke="var(--pipe-main)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />`;
  }

  const fertSvg =
    state.layers.fertigation && state.fertigationActive
      ? `<path d="M ${pump.x} ${pump.y} L ${pump.x + 85} ${pump.y} L ${pump.x + 115} ${pump.y - 42}" fill="none" stroke="var(--pipe-fert)" stroke-width="2.8" stroke-linecap="round" />`
      : "";

  // 5. Polígono en proceso de dibujo por el usuario
  let drawingSvg = "";
  if (drawingVertices.length > 0) {
    const ptsStr = drawingVertices.map((p) => `${p.x},${p.y}`).join(" ");
    drawingSvg = `
      <polyline points="${ptsStr}" fill="rgba(2, 132, 199, 0.18)" stroke="var(--hydraulic)" stroke-width="2.5" stroke-dasharray="4 2" />
      ${drawingVertices.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="5" fill="var(--hydraulic)" stroke="#FFF" stroke-width="1.5" />`).join("")}
    `;
  }

  // 6. Estacas Topográficas RTK
  const waypointsSvg = (state.gpsWaypoints || [])
    .map(
      (wp) => `
      <g transform="translate(${wp.x}, ${wp.y})">
        <circle cx="0" cy="0" r="12" fill="#0E7490" fill-opacity="0.18" stroke="#0E7490" stroke-width="1.3" />
        <circle cx="0" cy="0" r="4.5" fill="#0E7490" stroke="#FFFFFF" stroke-width="1.5" />
        <text x="10" y="-7" fill="#0E7490" font-family="Source Code Pro, monospace" font-size="9.5" font-weight="700">${wp.id} (${wp.elevM}m)</text>
      </g>`
    )
    .join("");

  const pillBg = isDark ? "rgba(16, 20, 19, 0.90)" : "rgba(255, 255, 255, 0.93)";
  const pillStroke = isDark ? "#3E4945" : "#BEC9C4";
  const pillText = isDark ? "#E0E3E0" : "#181C1B";
  const anyV2Warn = sim.blocks.some((b) => b.valveId === "V2" && b.status === "warning");
  const v2Stroke = anyV2Warn ? (isDark ? "#FBBF24" : "#B45309") : "var(--pipe-main)";

  svg.innerHTML = `
    <defs>
      <pattern id="fieldGridUnified" width="34" height="34" patternUnits="userSpaceOnUse">
        <path d="M 34 0 L 0 0 0 34" fill="none" stroke="var(--map-grid)" stroke-width="0.85" />
      </pattern>
    </defs>
    <rect x="-2000" y="-2000" width="5000" height="5000" fill="url(#fieldGridUnified)" />
    ${contoursSvg}
    ${cadRefSvg}
    ${blocksSvg}
    ${tertiariesSvg}
    ${fertSvg}
    ${mainlineSvg}
    ${waypointsSvg}
    ${drawingSvg}

    <!-- Nodo Cabezal (Arrastrable) -->
    <g data-drag-type="pump" data-drag-id="PUMP" style="cursor:grab;">
      <circle cx="${pump.x}" cy="${pump.y}" r="9" fill="var(--pipe-main)" stroke="#FFFFFF" stroke-width="2.2" />
      <rect x="${pump.x + 12}" y="${pump.y - 10}" width="118" height="19" rx="4" fill="${pillBg}" stroke="${pillStroke}" />
      <text x="${pump.x + 17}" y="${pump.y + 3}" fill="var(--pipe-main)" font-family="Source Code Pro, monospace" font-size="10" font-weight="700">Cabezal (${state.pumpPressureMca} mca)</text>
    </g>

    <!-- Nodo Válvula V1 (Arrastrable) -->
    <g data-drag-type="valve" data-drag-id="V1">
      <circle class="valve-handle" cx="${v1.x}" cy="${v1.y}" r="8.5" fill="${isDark ? "#101413" : "#FFFFFF"}" stroke="var(--pipe-main)" stroke-width="2.8" />
      <rect x="${v1.x - 52}" y="${v1.y - 29}" width="104" height="18" rx="4" fill="${pillBg}" stroke="${pillStroke}" />
      <text x="${v1.x}" y="${v1.y - 16}" text-anchor="middle" fill="${pillText}" font-family="Source Code Pro, monospace" font-size="10" font-weight="700">V1 · ${sim.pValveV1Mca} mca</text>
    </g>

    <!-- Nodo Válvula V2 (Arrastrable) -->
    <g data-drag-type="valve" data-drag-id="V2">
      <circle class="valve-handle" cx="${v2.x}" cy="${v2.y}" r="8.5" fill="${isDark ? "#101413" : "#FFFFFF"}" stroke="${v2Stroke}" stroke-width="2.8" />
      <rect x="${v2.x + 12}" y="${v2.y - 10}" width="104" height="18" rx="4" fill="${pillBg}" stroke="${v2Stroke}" />
      <text x="${v2.x + 17}" y="${v2.y + 3}" fill="${pillText}" font-family="Source Code Pro, monospace" font-size="10" font-weight="700">V2 · ${sim.pValveV2Mca} mca</text>
    </g>
  `;
}

/* ==========================================================================
   PERFIL PIEZOMÉTRICO LONGITUDINAL
   ========================================================================== */

function renderPiezometricProfile(sim) {
  const svg = document.getElementById("piezometric-svg");
  if (!svg) return;

  const pts = sim.profilePoints;
  const allVals = pts.flatMap((p) => [p.zM, p.hglM]);
  const minElev = Math.floor(Math.min(...allVals) - 4);
  const maxElev = Math.ceil(Math.max(...allVals) + 4);
  const spanElev = Math.max(10, maxElev - minElev);
  const maxDist = Math.max(50, pts[pts.length - 1].distM);

  const mapX = (d) => 54 + (d / maxDist) * 690;
  const mapY = (elev) => 142 - ((elev - minElev) / spanElev) * 118;

  const terrainLine = pts.map((p) => `${mapX(p.distM).toFixed(1)},${mapY(p.zM).toFixed(1)}`).join(" ");
  const hglLine = pts.map((p) => `${mapX(p.distM).toFixed(1)},${mapY(p.hglM).toFixed(1)}`).join(" ");
  const terrainArea = `M ${mapX(0)},142 L ${pts.map((p) => `${mapX(p.distM).toFixed(1)} ${mapY(p.zM).toFixed(1)}`).join(" L ")} L ${mapX(maxDist)},142 Z`;

  const lastPt = pts[pts.length - 1];
  const lastX = mapX(lastPt.distM);
  const lastY = mapY(lastPt.hglM);
  const crit = sim.criticalBlock;
  const dotColor = crit.status === "warning" ? "#F59E0B" : "#10B981";

  svg.innerHTML = `
    <line x1="54" y1="24" x2="746" y2="24" stroke="var(--outline-variant)" stroke-opacity="0.45" />
    <line x1="54" y1="83" x2="746" y2="83" stroke="var(--outline-variant)" stroke-opacity="0.45" />
    <line x1="54" y1="142" x2="746" y2="142" stroke="var(--outline)" stroke-width="1.2" />

    <text x="4" y="28" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">${maxElev} m</text>
    <text x="4" y="87" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">${Math.round((minElev + maxElev) / 2)} m</text>
    <text x="4" y="145" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">${minElev} m</text>

    <path d="${terrainArea}" fill="var(--surface-container)" fill-opacity="0.75" />
    <polyline points="${terrainLine}" fill="none" stroke="var(--outline)" stroke-width="2.2" />
    <polyline points="${hglLine}" fill="none" stroke="var(--primary)" stroke-width="2.8" />

    ${pts.slice(2).map((p) => `<circle cx="${mapX(p.distM)}" cy="${mapY(p.hglM)}" r="4.5" fill="${p === lastPt ? dotColor : "var(--hydraulic)"}" stroke="#FFF" stroke-width="1.2" />`).join("")}

    <text x="${Math.min(630, lastX - 95)}" y="${Math.max(18, lastY - 9)}" fill="var(--on-surface)" font-family="Source Code Pro, monospace" font-size="10.5" font-weight="700">${crit.name}: ${crit.pMinMca} mca</text>
    <text x="54" y="160" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">0 m (Cabezal)</text>
    <text x="${mapX(pts[2].distM) - 22}" y="160" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">${pts[2].label}</text>
    <text x="695" y="160" fill="var(--on-surface-variant)" font-family="Source Code Pro, monospace" font-size="10">${maxDist} m</text>
  `;
}

/* ==========================================================================
   TABLA TÉCNICA EDITABLE DE BLOQUES (Estilo Ingeniería Hidráulica)
   ========================================================================== */

function renderEditableBlocksTable(sim) {
  const tbody = document.getElementById("blocks-table-tbody");
  if (!tbody) return;

  // Evitar sobrescribir el foco si el usuario está escribiendo dentro de una celda de la tabla
  if (tbody.contains(document.activeElement) && document.activeElement.tagName === "INPUT") {
    // Actualizar solo las celdas calculadas de salida en cada fila
    sim.blocks.forEach((b, idx) => {
      const row = tbody.querySelector(`tr[data-row-idx="${idx}"]`);
      if (!row) return;
      row.querySelector(".cell-q").textContent = b.flowLs;
      const pCell = row.querySelector(".cell-pmin");
      pCell.textContent = b.pMinMca;
      pCell.style.color = b.status === "warning" ? "var(--warning)" : "var(--success)";
      row.querySelector(".cell-eu").textContent = `${b.euExact}%`;
      row.querySelector(".cell-qratio").textContent = `${b.qRatioPct}%`;
    });
    return;
  }

  tbody.innerHTML = sim.blocks
    .map(
      (b, idx) => `
      <tr data-row-idx="${idx}">
        <td><input type="text" class="tbl-input w-name" data-blk-idx="${idx}" data-blk-field="name" value="${b.name.replace(/"/g, "")}" aria-label="Nombre bloque"></td>
        <td><input type="number" step="0.05" min="0.01" class="tbl-input" data-blk-idx="${idx}" data-blk-field="areaHa" value="${b.areaHa}" aria-label="Área hectáreas"></td>
        <td>
          <select class="tbl-input w-sm" data-blk-idx="${idx}" data-blk-field="valveId" aria-label="Válvula asignada">
            <option value="V1" ${b.valveId === "V1" ? "selected" : ""}>V1</option>
            <option value="V2" ${b.valveId === "V2" ? "selected" : ""}>V2</option>
          </select>
        </td>
        <td><input type="number" step="0.1" class="tbl-input" data-blk-idx="${idx}" data-blk-field="inletElevM" value="${b.inletElevM}" aria-label="Cota entrada"></td>
        <td><input type="number" step="0.1" class="tbl-input w-sm" data-blk-idx="${idx}" data-blk-field="slopeDeltaM" value="${b.slopeDeltaM}" title="Positivo = sube pendiente; Negativo = baja a favor" aria-label="Desnivel lateral"></td>
        <td><input type="number" step="1" min="5" class="tbl-input w-sm" data-blk-idx="${idx}" data-blk-field="lateralLenM" value="${b.lateralLenM}" aria-label="Largo lateral"></td>
        <td><input type="number" step="1" min="20" class="tbl-input w-sm" data-blk-idx="${idx}" data-blk-field="submainDiamMm" value="${b.submainDiamMm || 50}" aria-label="Diámetro interno terciaria"></td>
        <td><input type="number" step="1" min="1" max="12" class="tbl-input w-sm" data-blk-idx="${idx}" data-blk-field="shiftNum" value="${b.shiftNum || 1}" aria-label="Turno de riego"></td>
        <td class="cell-q tabular-nums" style="font-family:var(--font-mono);font-weight:700;">${b.flowLs}</td>
        <td class="cell-pmin tabular-nums" style="font-family:var(--font-mono);font-weight:700;color:${b.status === "warning" ? "var(--warning)" : "var(--success)"};">${b.pMinMca}</td>
        <td class="cell-eu tabular-nums" style="font-family:var(--font-mono);font-weight:700;">${b.euExact}%</td>
        <td class="cell-qratio tabular-nums" style="font-family:var(--font-mono);">${b.qRatioPct}%</td>
        <td>
          ${sim.blocks.length > 1 ? `<button type="button" class="icon-btn btn-sm" data-del-blk="${idx}" title="Eliminar bloque" aria-label="Eliminar bloque">✕</button>` : ""}
        </td>
      </tr>`
    )
    .join("");
}

/* ==========================================================================
   SINCRONIZACIÓN DE FORMULARIOS ABIERTOS Y DIAGNÓSTICOS
   ========================================================================== */

function setInputValIfUnfocused(id, val) {
  const el = document.getElementById(id);
  if (el && document.activeElement !== el) {
    el.value = val;
  }
}

function syncStepVisibility() {
  const steps = ["step-1", "step-2", "step-3", "step-4"];
  steps.forEach((st) => {
    const panel = document.getElementById(`panel-${st}`);
    if (panel) panel.hidden = state.activeStep !== st;
  });
  document.querySelectorAll('[role="tab"]').forEach((t) => {
    const sel = t.dataset.step === state.activeStep;
    t.setAttribute("aria-selected", String(sel));
    t.tabIndex = sel ? 0 : -1;
  });
  document.querySelectorAll(".mini-step-btn").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.miniStep === state.activeStep));
  });
}

function renderAll() {
  latestSim = runHydraulicSimulation(state);
  const sim = latestSim;

  const normalizedPosture = state.viewPosture === "guided" ? "tablet" : (state.viewPosture || "auto");
  state.viewPosture = normalizedPosture;
  document.getElementById("app-shell").dataset.posture = normalizedPosture;
  document.body.dataset.activePosture = normalizedPosture;
  document.querySelectorAll(".posture-btn").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.postureTarget === normalizedPosture));
  });
  const returnPcBtn = document.getElementById("btn-return-pc");
  if (returnPcBtn) {
    returnPcBtn.hidden = normalizedPosture === "auto" || normalizedPosture === "studio";
  }

  syncStepVisibility();

  // Cabecera
  setInputValIfUnfocused("input-project-name-top", state.projectName);
  setInputValIfUnfocused("inp-proj-name", state.projectName);
  document.getElementById("header-area-summary").textContent = `(${sim.totalAreaHa} ha · ${sim.blocks.length} bloques · Cota ${state.pumpNode.elevM} m)`;
  document.getElementById("map-source-title").textContent = state.cadOverlay
    ? `Plano CAD Activo: ${state.cadOverlay.sourceFile} (${state.cadOverlay.format})`
    : "Plano Vectorial Interactivo de Bloques y Curvas";

  document.getElementById("climate-badge-text").textContent = `FAO-56: ETc ${sim.etcMmDay} mm/día`;
  document.getElementById("active-formula-pill").textContent =
    state.frictionMethod === "hazen" ? `Hazen-Williams (C=${sim.pipe.hazenC})` : "Darcy-Weisbach 2026";

  const syncBadge = document.getElementById("sync-status-btn");
  const pendingCount = (state.outboxQueue || []).filter((e) => e.ts.includes("Offline")).length;
  if (state.offlineSimulated) {
    syncBadge.classList.add("is-offline");
    syncBadge.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">cloud_off</span><span>Offline (${pendingCount})</span>`;
  } else {
    syncBadge.classList.remove("is-offline");
    syncBadge.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">cloud_done</span><span>Sincronizado</span>`;
  }

  // Banner de modo dibujo / captura en mapa
  const banner = document.getElementById("map-mode-banner");
  const bannerTxt = document.getElementById("map-mode-text");
  const finishBtn = document.getElementById("btn-finish-draw");
  if (state.toolMode === "draw-block") {
    banner.hidden = false;
    finishBtn.hidden = drawingVertices.length < 3;
    bannerTxt.textContent = `Dibujando Bloque (${drawingVertices.length} vértices): haz clic en el plano para trazar el polígono`;
  } else if (state.toolMode === "gps-capture") {
    banner.hidden = false;
    finishBtn.hidden = true;
    bannerTxt.textContent = "Toca cualquier punto del plano para registrar una estaca topográfica RTK";
  } else if (state.toolMode === "move-valve") {
    banner.hidden = false;
    finishBtn.hidden = true;
    bannerTxt.textContent = "Haz clic o arrastra V1, V2 o el Cabezal sobre el plano para reubicarlos";
  } else {
    banner.hidden = true;
  }

  document.getElementById("btn-draw-block").classList.toggle("is-active", state.toolMode === "draw-block");
  document.getElementById("btn-gps-capture").classList.toggle("is-active", state.toolMode === "gps-capture");
  document.getElementById("btn-move-valve").classList.toggle("is-active", state.toolMode === "move-valve");

  // KPIs
  const euEl = document.getElementById("kpi-eu");
  euEl.textContent = `EU ${sim.globalEuPct}%`;
  euEl.classList.toggle("is-good", sim.globalEuPct >= 90);
  document.getElementById("kpi-pressure").textContent = `${sim.pValveV1Mca} m.c.a.`;
  document.getElementById("kpi-flow").textContent = `${sim.totalFlowLs} L/s`;
  document.getElementById("kpi-velocity").textContent = `${sim.maxVelocityMs} m/s`;

  const hammerCard = document.getElementById("kpi-hammer-card");
  hammerCard.classList.toggle("is-alert", !sim.hammerOk);
  document.getElementById("kpi-hammer-text").textContent = `ΔH: +${sim.waterHammerDeltaHM} m (${sim.hammerOk ? "OK" : "Alerta PN"})`;

  // Sidebar Bloques
  document.getElementById("sidebar-blocks-count").textContent = String(sim.blocks.length);
  document.getElementById("sidebar-block-list").innerHTML = sim.blocks
    .map(
      (b) => `
      <button type="button" class="block-item ${state.selectedBlockId === b.id ? "is-selected" : ""} ${b.status === "warning" ? "is-warning" : ""}" data-select-block="${b.id}">
        <div style="display:flex;justify-content:space-between;font-weight:700;font-size:12px;">
          <span>${b.name}</span>
          <span class="tabular-nums">${b.areaHa} ha · T${b.shiftNum || 1}</span>
        </div>
        <div style="font-family:var(--font-mono);font-size:10.8px;margin-top:2px;" class="tabular-nums">
          P: ${b.pMinMca} mca · Q: ${b.flowLs} L/s · EU ${b.euPct}%
        </div>
      </button>`
    )
    .join("");

  // Capas
  document.querySelectorAll("[data-layer-toggle]").forEach((btn) => {
    const on = Boolean(state.layers[btn.dataset.layerToggle]);
    btn.setAttribute("aria-pressed", String(on));
    const icon = btn.querySelector(".layer-vis-icon");
    if (icon) icon.textContent = on ? "visibility" : "visibility_off";
  });

  // Sincronizar TODOS los inputs numéricos abiertos
  setInputValIfUnfocused("inp-px-scale", state.pxToMeters);
  setInputValIfUnfocused("inp-pump-elev", state.pumpNode.elevM);
  setInputValIfUnfocused("inp-pump-pressure", state.pumpPressureMca);
  setInputValIfUnfocused("inp-pump-p-quick", state.pumpPressureMca);
  setInputValIfUnfocused("inp-filter-loss", state.headFilterLossMca);
  setInputValIfUnfocused("inp-pump-eff", state.pumpEfficiencyPct);
  setInputValIfUnfocused("inp-kwh-cost", state.energyCostUsdKwh);

  document.getElementById("select-crop").value = state.cropId;
  setInputValIfUnfocused("inp-crop-name", state.cropParams.name);
  setInputValIfUnfocused("inp-row-sp", state.cropParams.rowSpacingM);
  setInputValIfUnfocused("inp-plant-sp", state.cropParams.plantSpacingM);
  setInputValIfUnfocused("inp-et0", state.et0MmDay);
  setInputValIfUnfocused("inp-kc", state.cropParams.kcPeak);
  setInputValIfUnfocused("inp-app-eff", state.cropParams.appEfficiencyPct);
  setInputValIfUnfocused("inp-em-plant", state.cropParams.emittersPerPlant);

  document.getElementById("select-emitter").value = state.emitterId;
  setInputValIfUnfocused("inp-em-q", state.emitterParams.qNominalLh);
  setInputValIfUnfocused("inp-em-x", state.emitterParams.exponentX);
  setInputValIfUnfocused("inp-em-sp", state.emitterParams.spacingM);
  setInputValIfUnfocused("inp-em-lines", state.emitterParams.linesPerRow);
  setInputValIfUnfocused("inp-lat-di", state.emitterParams.lateralInnerMm);
  setInputValIfUnfocused("inp-em-cv", state.emitterParams.cvMfg);
  setInputValIfUnfocused("inp-em-barb", state.emitterParams.barbIndex);
  setInputValIfUnfocused("inp-lat-price", state.emitterParams.lateralPriceUsdM);

  document.getElementById("select-method").value = state.frictionMethod;
  setInputValIfUnfocused("inp-water-temp", state.waterTempC);
  document.getElementById("check-fertigation").checked = state.fertigationActive;
  document.getElementById("meta-viscosity").textContent = `ν = ${(sim.viscosityNu * 1e6).toFixed(3)} mm²/s · Re = ${sim.reynoldsMain.toLocaleString("es-CL")}`;

  document.getElementById("select-pipe").value = state.pipeId;
  setInputValIfUnfocused("inp-pipe-dn", state.pipeParams.nominalMm);
  setInputValIfUnfocused("inp-pipe-di", state.pipeParams.innerMm);
  setInputValIfUnfocused("inp-pipe-pn", state.pipeParams.pnBar);
  setInputValIfUnfocused("inp-pipe-eps", state.pipeParams.roughnessMm);
  setInputValIfUnfocused("inp-pipe-c", state.pipeParams.hazenC);
  setInputValIfUnfocused("inp-pipe-cel", state.pipeParams.waveCelerityMs);
  setInputValIfUnfocused("inp-pipe-len", state.mainlineLengthOverrideM);
  setInputValIfUnfocused("inp-pipe-price", state.pipeParams.priceUsdM);
  setInputValIfUnfocused("inp-valves-cost", state.valvesFittingsBaseUsd);

  // Panel Diagnóstico Paso 4
  document.getElementById("diag-summary-grid").innerHTML = `
    <div><strong>Reynolds Matriz:</strong><br><span class="tabular-nums">${sim.reynoldsMain.toLocaleString("es-CL")} (f=${sim.frictionFactorF})</span></div>
    <div><strong>Pérdida Matriz hf:</strong><br><span class="tabular-nums">${sim.hfMainTotalM} m.c.a.</span></div>
    <div><strong>Potencia Bomba:</strong><br><span class="tabular-nums">${sim.pumpPowerKw} kW (${sim.specificEnergyKwhM3} kWh/m³)</span></div>
    <div><strong>Costo Eléctrico:</strong><br><span class="tabular-nums">$${sim.dailyEnergyUsd} USD/día</span></div>
    <div><strong>Lámina Bruta:</strong><br><span class="tabular-nums">${sim.grossDepthMmDay} mm/día (${sim.numShifts} turnos)</span></div>
    <div><strong>Tiempo Riego:</strong><br><span class="tabular-nums">${sim.irrigationHoursPerShift} h/turno (${sim.irrigationHoursDay} h tot)</span></div>
  `;

  // Alerta Auto-Optimización
  const warnBlocks = sim.blocks.filter((b) => b.status === "warning");
  const optBox = document.getElementById("auto-optimize-box");
  optBox.hidden = warnBlocks.length === 0;
  if (warnBlocks.length > 0) {
    document.getElementById("alert-block-title").textContent = `Alerta Hidráulica en: ${warnBlocks.map((b) => b.name).join(", ")}`;
    document.getElementById("alert-block-desc").textContent = `Presión mínima detectada (${warnBlocks[0].pMinMca} m.c.a.) inferior a ${warnBlocks[0].reqPressureMca} m.c.a.`;
  }

  // Tarjeta BOM
  document.getElementById("bom-total-badge").textContent = `BOM: $${sim.bom.totalBomUsd.toLocaleString("en-US")} USD`;
  document.getElementById("bom-row-pipe-name").textContent = `Matriz ${state.pipeParams.shortName} Ø${state.pipeParams.nominalMm} (${sim.bom.mainlineMeters} m)`;
  document.getElementById("bom-row-pipe-cost").textContent = `$${sim.bom.costMainlineUsd.toLocaleString("en-US")} USD`;
  document.getElementById("bom-row-lat-name").textContent = `Laterales Ø${state.emitterParams.lateralInnerMm}mm (${sim.bom.lateralMeters.toLocaleString("en-US")} m)`;
  document.getElementById("bom-row-lat-cost").textContent = `$${sim.bom.costLateralsUsd.toLocaleString("en-US")} USD`;
  document.getElementById("bom-row-valves-cost").textContent = `$${sim.bom.costValvesFittingsUsd.toLocaleString("en-US")} USD`;

  renderEditableBlocksTable(sim);
  renderParcelMap(sim);
  renderPiezometricProfile(sim);
}

/* ==========================================================================
   INTERACCIÓN EN EL LIENZO (DIBUJO DE BLOQUES, ARRASTRE NODOS, ZOOM & PAN)
   ========================================================================== */

function clientToSvgCoords(svg, clientX, clientY) {
  const rect = svg.getBoundingClientRect();
  const nx = (clientX - rect.left) / rect.width;
  const ny = (clientY - rect.top) / rect.height;
  return {
    x: Number((viewBox.x + nx * viewBox.w).toFixed(1)),
    y: Number((viewBox.y + ny * viewBox.h).toFixed(1))
  };
}

function finishDrawingBlock() {
  if (drawingVertices.length < 3) {
    showToast("Marca al menos 3 vértices en el plano para cerrar un bloque.");
    return;
  }
  const scale = Number(state.pxToMeters) || 0.541;
  const areaM2 = computePolygonAreaSqUnits(drawingVertices) * scale * scale;
  const areaHa = Math.max(0.05, Number((areaM2 / 10000).toFixed(2)));
  const cx = Number((drawingVertices.reduce((s, p) => s + p.x, 0) / drawingVertices.length).toFixed(1));
  const cy = Number((drawingVertices.reduce((s, p) => s + p.y, 0) / drawingVertices.length).toFixed(1));
  const z = interpolateElevationM(cx, cy, state.pumpNode.elevM);

  const idx = state.blocks.length + 1;
  const newId = `B-0${idx}`;
  state.blocks.push({
    id: newId,
    name: newId,
    areaHa,
    valveId: cy < 200 ? "V1" : "V2",
    inletElevM: z,
    lateralLenM: Math.max(20, Math.round(Math.sqrt(areaM2) * 0.7)),
    slopeDeltaM: 0.4,
    submainDiamMm: 50,
    submainLenM: 35,
    reqPressureMca: 12.2,
    shiftNum: 1,
    points: drawingVertices.map((p) => `${p.x},${p.y}`).join(" "),
    labelPos: { x: cx - 36, y: cy - 4 },
    subPos: { x: cx - 42, y: cy + 14 }
  });

  drawingVertices = [];
  state.toolMode = "inspect";
  state.selectedBlockId = newId;
  saveState("DRAW_POLYGON_BLOCK", `Bloque ${newId} trazado en lienzo (${areaHa} ha)`);
  renderAll();
  showToast(`Bloque ${newId} creado (${areaHa} ha) e incorporado al cálculo hidráulico`);
}

function bindCanvasEvents() {
  const svg = document.getElementById("parcel-svg");

  svg.addEventListener("pointerdown", (e) => {
    const dragTarget = e.target.closest("[data-drag-type]");
    if (dragTarget && state.toolMode !== "draw-block") {
      draggingNode = { type: dragTarget.dataset.dragType, id: dragTarget.dataset.dragId };
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }

    const pt = clientToSvgCoords(svg, e.clientX, e.clientY);

    if (state.toolMode === "draw-block") {
      drawingVertices.push(pt);
      renderAll();
      return;
    }

    if (state.toolMode === "gps-capture") {
      const z = interpolateElevationM(pt.x, pt.y, state.pumpNode.elevM);
      const wpId = `RTK-0${(state.gpsWaypoints?.length || 0) + 1}`;
      state.gpsWaypoints.push({ id: wpId, x: pt.x, y: pt.y, elevM: z, accCm: 1.8 });
      state.toolMode = "inspect";
      saveState("CAPTURE_RTK", `Estaca ${wpId} en cota ${z} m`);
      renderAll();
      showToast(`Estaca ${wpId} registrada en cota ${z} m`);
      return;
    }

    if (state.toolMode === "move-valve") {
      const targetId = pt.y < 195 ? "V1" : "V2";
      state.valves[targetId] = { id: targetId, x: pt.x, y: pt.y };
      state.toolMode = "inspect";
      saveState("PLACE_VALVE", `Válvula ${targetId} ubicada en (${pt.x}, ${pt.y})`);
      renderAll();
      return;
    }

    const blkEl = e.target.closest("[data-block-id]");
    if (blkEl) {
      state.selectedBlockId = blkEl.dataset.blockId;
      renderAll();
      return;
    }

    // Panning libre al arrastrar el fondo del plano
    isPanning = true;
    panStart = { x: e.clientX, y: e.clientY, vx: viewBox.x, vy: viewBox.y };
    svg.setPointerCapture(e.pointerId);
  });

  svg.addEventListener("pointermove", (e) => {
    if (draggingNode) {
      const pt = clientToSvgCoords(svg, e.clientX, e.clientY);
      if (draggingNode.type === "pump") {
        state.pumpNode.x = pt.x;
        state.pumpNode.y = pt.y;
      } else {
        state.valves[draggingNode.id] = { id: draggingNode.id, x: pt.x, y: pt.y };
      }
      renderAll();
      return;
    }

    if (isPanning) {
      const rect = svg.getBoundingClientRect();
      const dx = ((e.clientX - panStart.x) / rect.width) * viewBox.w;
      const dy = ((e.clientY - panStart.y) / rect.height) * viewBox.h;
      viewBox.x = panStart.vx - dx;
      viewBox.y = panStart.vy - dy;
      applyViewBox();
    }
  });

  const stopPointer = () => {
    if (draggingNode) {
      saveState("MOVE_NODE_3D", `Nodo ${draggingNode.id} reposicionado`);
      draggingNode = null;
    }
    isPanning = false;
  };
  svg.addEventListener("pointerup", stopPointer);
  svg.addEventListener("pointercancel", stopPointer);

  svg.addEventListener("dblclick", () => {
    if (state.toolMode === "draw-block" && drawingVertices.length >= 3) {
      finishDrawingBlock();
    }
  });

  // Zoom con rueda del mouse en el plano CAD
  svg.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.14 : 0.88;
      const nw = Math.max(140, Math.min(2400, viewBox.w * factor));
      const nh = Math.max(85, Math.min(1450, viewBox.h * factor));
      viewBox.x += (viewBox.w - nw) / 2;
      viewBox.y += (viewBox.h - nh) / 2;
      viewBox.w = nw;
      viewBox.h = nh;
      applyViewBox();
    },
    { passive: false }
  );

  document.getElementById("btn-zoom-in").addEventListener("click", () => {
    viewBox.x += viewBox.w * 0.1;
    viewBox.y += viewBox.h * 0.1;
    viewBox.w *= 0.8;
    viewBox.h *= 0.8;
    applyViewBox();
  });

  document.getElementById("btn-zoom-out").addEventListener("click", () => {
    viewBox.x -= viewBox.w * 0.125;
    viewBox.y -= viewBox.h * 0.125;
    viewBox.w *= 1.25;
    viewBox.h *= 1.25;
    applyViewBox();
  });

  document.getElementById("btn-zoom-fit").addEventListener("click", () => {
    viewBox = { x: 0, y: 0, w: 680, h: 410 };
    applyViewBox();
  });
}

/* ==========================================================================
   MODAL IMPORTADOR CAD (.DWG / .DXF / KML / GEOJSON / CSV)
   ========================================================================== */

function renderCadMapperUI(parsed) {
  pendingParsedCad = parsed;
  const sec = document.getElementById("cad-mapper-section");
  sec.hidden = false;

  document.getElementById("cad-file-summary").textContent = `${parsed.fileName} (${parsed.format}) — ${parsed.entities.length} entidades en ${parsed.layers.length} capas`;
  document.getElementById("cad-bounds-summary").textContent = `Extensión CAD: ΔX = ${parsed.bounds.spanX.toFixed(1)} u × ΔY = ${parsed.bounds.spanY.toFixed(1)} u | Cotas Z: ${parsed.bounds.minZ.toFixed(1)} – ${parsed.bounds.maxZ.toFixed(1)} m`;
  document.getElementById("select-cad-units").value = String(parsed.suggestedUnitScale);

  const roleOptions = [
    ["blocks", "Bloques / Sectores de Riego (Calcula ha)"],
    ["contours", "Curvas de Nivel / Topografía"],
    ["mainline", "Tubería Matriz Principal"],
    ["tertiaries", "Tuberías Terciarias"],
    ["valves", "Válvulas / Nodos / Cabezal"],
    ["reference", "Trazos de Referencia CAD"],
    ["ignore", "Ignorar Capa"]
  ];

  document.getElementById("cad-layers-tbody").innerHTML = parsed.layers
    .map(
      (l) => `
      <tr>
        <td><strong>${l.name.replace(/[<>&]/g, "")}</strong></td>
        <td class="tabular-nums" style="font-size:11.5px;">
          ${l.closedPolygons ? `${l.closedPolygons} políg. ` : ""}
          ${l.openPolylines ? `${l.openPolylines} líneas ` : ""}
          ${l.points ? `${l.points} ptos ` : ""}
          ${l.texts ? `${l.texts} textos` : ""}
        </td>
        <td>
          <select class="control-select" data-cad-layer-role="${l.name.replace(/"/g, "&quot;")}">
            ${roleOptions.map(([val, lbl]) => `<option value="${val}" ${l.suggestedRole === val ? "selected" : ""}>${lbl}</option>`).join("")}
          </select>
        </td>
      </tr>`
    )
    .join("");
}

async function handleUserCadFile(file) {
  if (!file) return;
  const statusEl = document.getElementById("cad-parse-status");
  statusEl.textContent = `Leyendo ${file.name}...`;
  try {
    const parsed = await parseCadOrGisFile(file, (msg) => {
      statusEl.textContent = msg;
    });
    statusEl.textContent = `Archivo ${parsed.format} decodificado correctamente. Revisa la asignación de capas:`;
    renderCadMapperUI(parsed);
  } catch (err) {
    statusEl.textContent = `Error al abrir archivo: ${err.message}`;
  }
}

function bindCadImporterModal() {
  const dlg = document.getElementById("cad-import-dialog");
  const fileInp = document.getElementById("input-cad-file");
  const dropzone = document.getElementById("cad-dropzone");

  const openModal = () => dlg.showModal();
  document.getElementById("btn-open-cad-top").addEventListener("click", openModal);
  document.getElementById("btn-open-cad-map").addEventListener("click", openModal);
  document.getElementById("btn-open-cad-step1").addEventListener("click", openModal);

  dropzone.addEventListener("click", () => fileInp.click());
  fileInp.addEventListener("change", (e) => {
    if (e.target.files?.[0]) handleUserCadFile(e.target.files[0]);
    fileInp.value = "";
  });

  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("is-dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("is-dragover");
    if (e.dataTransfer?.files?.[0]) handleUserCadFile(e.dataTransfer.files[0]);
  });

  document.getElementById("btn-load-sample-dxf").addEventListener("click", () => {
    const sampleText = generateSampleAutocadDxf();
    const parsed = parseAsciiDxf(sampleText, "Predio_4_Bloques_AutoCAD.dxf");
    document.getElementById("cad-parse-status").textContent = "Plano DXF multicapa cargado. Puedes ajustar los roles de cada capa:";
    renderCadMapperUI(parsed);
  });

  document.getElementById("btn-download-sample-dxf").addEventListener("click", () => {
    downloadTextFile("Ejemplo_Multicapa_AutoCAD.dxf", generateSampleAutocadDxf(), "application/dxf");
    showToast("Archivo Ejemplo_Multicapa_AutoCAD.dxf descargado");
  });

  document.getElementById("btn-apply-cad").addEventListener("click", () => {
    if (!pendingParsedCad) return;
    const roles = {};
    document.querySelectorAll("[data-cad-layer-role]").forEach((sel) => {
      roles[sel.dataset.cadLayerRole] = sel.value;
    });
    const unitScale = Number(document.getElementById("select-cad-units").value) || 1.0;
    state = applyCadToProjectState(pendingParsedCad, roles, unitScale, state);
    viewBox = { x: 0, y: 0, w: 680, h: 410 };
    saveState("IMPORT_CAD_PLAN", `Plano ${pendingParsedCad.fileName} (${state.blocks.length} bloques, ${state.totalAreaHa} ha)`);
    dlg.close();
    renderAll();
    showToast(`Plano ${pendingParsedCad.format} aplicado: ${state.blocks.length} bloques (${state.totalAreaHa} ha)`);
  });
}

/* ==========================================================================
   VINCULACIÓN DE TODAS LAS VARIABLES NUMÉRICAS Y TABLA EDITABLE
   ========================================================================== */

function populateCatalogSelects() {
  const fill = (id, items, getLabel, includeCustom = true) => {
    const sel = document.getElementById(id);
    const opts = items.map((it) => `<option value="${it.id}">${getLabel(it)}</option>`);
    if (includeCustom) opts.push(`<option value="custom">✎ Personalizado (Variables editadas)</option>`);
    sel.innerHTML = opts.join("");
  };
  fill("select-pipe", PIPE_CATALOG, (p) => p.label);
  fill("select-emitter", EMITTER_CATALOG, (e) => e.label);
  fill("select-crop", CROP_CATALOG, (c) => `${c.name} (${c.rowSpacingM}×${c.plantSpacingM} m · Kc ${c.kcPeak})`);
}

function bindVariableInputs() {
  // Nombre del proyecto sincronizado
  const onName = (e) => {
    state.projectName = e.target.value;
    saveState();
    renderAll();
  };
  document.getElementById("input-project-name-top").addEventListener("input", onName);
  document.getElementById("inp-proj-name").addEventListener("input", onName);

  // Helper para vincular inputs numéricos libres
  const bindNum = (id, setter) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", () => {
      const v = parseFloat(el.value);
      if (Number.isFinite(v)) {
        setter(v);
        saveState();
        renderAll();
      }
    });
  };

  // Etapa 1
  bindNum("inp-px-scale", (v) => { state.pxToMeters = Math.max(0.005, v); });
  bindNum("inp-pump-elev", (v) => { state.pumpNode.elevM = v; });
  bindNum("inp-pump-pressure", (v) => { state.pumpPressureMca = Math.max(1, v); });
  bindNum("inp-pump-p-quick", (v) => { state.pumpPressureMca = Math.max(1, v); });
  bindNum("inp-filter-loss", (v) => { state.headFilterLossMca = Math.max(0, v); });
  bindNum("inp-pump-eff", (v) => { state.pumpEfficiencyPct = Math.max(20, Math.min(98, v)); });
  bindNum("inp-kwh-cost", (v) => { state.energyCostUsdKwh = Math.max(0, v); });

  document.getElementById("btn-add-manual-wp").addEventListener("click", () => {
    const x = Number(document.getElementById("inp-wp-x").value) || 300;
    const y = Number(document.getElementById("inp-wp-y").value) || 200;
    const z = Number(document.getElementById("inp-wp-z").value) || 959.0;
    const id = `PTO-${(state.gpsWaypoints?.length || 0) + 1}`;
    state.gpsWaypoints.push({ id, x, y, elevM: z, accCm: 1.0 });
    saveState("MANUAL_SURVEY_PT", `Punto manual ${id} (${x}, ${y}, Z=${z} m)`);
    renderAll();
    showToast(`Punto topográfico ${id} agregado en cota ${z} m`);
  });

  // Etapa 2: Cultivo + Emisor
  document.getElementById("select-crop").addEventListener("change", (e) => {
    const found = CROP_CATALOG.find((c) => c.id === e.target.value);
    state.cropId = e.target.value;
    if (found) {
      state.cropParams = {
        name: found.name,
        rowSpacingM: found.rowSpacingM,
        plantSpacingM: found.plantSpacingM,
        kcPeak: found.kcPeak,
        emittersPerPlant: found.emittersPerPlant,
        appEfficiencyPct: found.appEfficiencyPct
      };
    }
    saveState("SELECT_CROP", `Cultivo: ${state.cropParams.name}`);
    renderAll();
  });

  document.getElementById("inp-crop-name").addEventListener("input", (e) => {
    state.cropParams.name = e.target.value;
    state.cropId = "custom";
    saveState();
    renderAll();
  });
  bindNum("inp-row-sp", (v) => { state.cropParams.rowSpacingM = Math.max(0.2, v); state.cropId = "custom"; });
  bindNum("inp-plant-sp", (v) => { state.cropParams.plantSpacingM = Math.max(0.1, v); state.cropId = "custom"; });
  bindNum("inp-et0", (v) => { state.et0MmDay = Math.max(0.2, v); });
  bindNum("inp-kc", (v) => { state.cropParams.kcPeak = Math.max(0.1, v); state.cropId = "custom"; });
  bindNum("inp-app-eff", (v) => { state.cropParams.appEfficiencyPct = Math.max(40, Math.min(99, v)); state.cropId = "custom"; });
  bindNum("inp-em-plant", (v) => { state.cropParams.emittersPerPlant = Math.max(1, Math.round(v)); state.cropId = "custom"; });

  document.getElementById("select-emitter").addEventListener("change", (e) => {
    const found = EMITTER_CATALOG.find((em) => em.id === e.target.value);
    state.emitterId = e.target.value;
    if (found) {
      state.emitterParams = {
        shortName: found.shortName,
        qNominalLh: found.qNominalLh,
        exponentX: found.exponentX,
        cvMfg: found.cvMfg,
        spacingM: found.spacingM,
        linesPerRow: found.linesPerRow,
        lateralInnerMm: found.lateralInnerMm,
        barbIndex: found.barbIndex,
        minCompMca: found.minCompMca,
        maxCompMca: found.maxCompMca,
        lateralPriceUsdM: found.lateralPriceUsdM
      };
    }
    saveState("SELECT_EMITTER", `Emisor: ${state.emitterParams.shortName}`);
    renderAll();
  });

  bindNum("inp-em-q", (v) => { state.emitterParams.qNominalLh = Math.max(0.1, v); state.emitterParams.shortName = `Emisor ${v} L/h`; state.emitterId = "custom"; });
  bindNum("inp-em-x", (v) => { state.emitterParams.exponentX = Math.max(0, Math.min(0.9, v)); state.emitterId = "custom"; });
  bindNum("inp-em-sp", (v) => { state.emitterParams.spacingM = Math.max(0.05, v); state.emitterId = "custom"; });
  bindNum("inp-em-lines", (v) => { state.emitterParams.linesPerRow = Math.max(1, Math.round(v)); state.emitterId = "custom"; });
  bindNum("inp-lat-di", (v) => { state.emitterParams.lateralInnerMm = Math.max(4, v); state.emitterId = "custom"; });
  bindNum("inp-em-cv", (v) => { state.emitterParams.cvMfg = Math.max(0.002, v); state.emitterId = "custom"; });
  bindNum("inp-em-barb", (v) => { state.emitterParams.barbIndex = Math.max(0.01, Math.min(0.65, v)); state.emitterId = "custom"; });
  bindNum("inp-lat-price", (v) => { state.emitterParams.lateralPriceUsdM = Math.max(0, v); state.emitterId = "custom"; });

  // Etapa 3: Método Físico + Tubería Matriz
  document.getElementById("select-method").addEventListener("change", (e) => {
    state.frictionMethod = e.target.value;
    saveState("CHANGE_FORMULA", `Fórmula cambiada a ${state.frictionMethod}`);
    renderAll();
  });

  bindNum("inp-water-temp", (v) => { state.waterTempC = Math.max(1, Math.min(50, v)); });
  document.getElementById("check-fertigation").addEventListener("change", (e) => {
    state.fertigationActive = e.target.checked;
    saveState();
    renderAll();
  });

  document.getElementById("select-pipe").addEventListener("change", (e) => {
    const found = PIPE_CATALOG.find((p) => p.id === e.target.value);
    state.pipeId = e.target.value;
    if (found) {
      state.pipeParams = {
        shortName: found.shortName,
        nominalMm: found.nominalMm,
        innerMm: found.innerMm,
        pnBar: found.pnBar,
        roughnessMm: found.roughnessMm,
        hazenC: found.hazenC,
        waveCelerityMs: found.waveCelerityMs,
        priceUsdM: found.priceUsdM
      };
    }
    saveState("SELECT_PIPE", `Tubería: ${state.pipeParams.shortName} Ø${state.pipeParams.nominalMm}`);
    renderAll();
  });

  bindNum("inp-pipe-dn", (v) => { state.pipeParams.nominalMm = Math.max(10, v); state.pipeId = "custom"; });
  bindNum("inp-pipe-di", (v) => { state.pipeParams.innerMm = Math.max(8, v); state.pipeParams.shortName = "Matriz Custom"; state.pipeId = "custom"; });
  bindNum("inp-pipe-pn", (v) => { state.pipeParams.pnBar = Math.max(1, v); state.pipeId = "custom"; });
  bindNum("inp-pipe-eps", (v) => { state.pipeParams.roughnessMm = Math.max(0.0001, v); state.pipeId = "custom"; });
  bindNum("inp-pipe-c", (v) => { state.pipeParams.hazenC = Math.max(50, v); state.pipeId = "custom"; });
  bindNum("inp-pipe-cel", (v) => { state.pipeParams.waveCelerityMs = Math.max(100, v); state.pipeId = "custom"; });
  bindNum("inp-pipe-len", (v) => { state.mainlineLengthOverrideM = Math.max(0, v); });
  bindNum("inp-pipe-price", (v) => { state.pipeParams.priceUsdM = Math.max(0, v); state.pipeId = "custom"; });
  bindNum("inp-valves-cost", (v) => { state.valvesFittingsBaseUsd = Math.max(0, v); });

  // Edición directa en la Tabla de Bloques
  const tbody = document.getElementById("blocks-table-tbody");
  const onBlockTableEdit = (e) => {
    const idx = Number(e.target.dataset.blkIdx);
    const field = e.target.dataset.blkField;
    if (Number.isNaN(idx) || !field || !state.blocks[idx]) return;

    if (field === "name" || field === "valveId") {
      state.blocks[idx][field] = e.target.value;
    } else {
      const val = parseFloat(e.target.value);
      if (Number.isFinite(val)) state.blocks[idx][field] = val;
    }
    saveState();
    renderAll();
  };
  tbody.addEventListener("input", onBlockTableEdit);
  tbody.addEventListener("change", onBlockTableEdit);

  tbody.addEventListener("click", (e) => {
    const delBtn = e.target.closest("[data-del-blk]");
    if (delBtn && state.blocks.length > 1) {
      const idx = Number(delBtn.dataset.delBlk);
      const removed = state.blocks.splice(idx, 1)[0];
      saveState("DELETE_BLOCK", `Bloque ${removed.name} eliminado`);
      renderAll();
    }
  });

  // Agregar nuevo bloque desde botón
  const addNewBlockRow = () => {
    const idx = state.blocks.length + 1;
    const id = `B-0${idx}`;
    const ox = 90 + ((idx * 75) % 360);
    const oy = 70 + ((idx * 55) % 210);
    state.blocks.push({
      id,
      name: id,
      areaHa: 1.0,
      valveId: idx % 2 === 0 ? "V2" : "V1",
      inletElevM: Number((Number(state.pumpNode.elevM) + 2.5).toFixed(1)),
      lateralLenM: 60,
      slopeDeltaM: 0.3,
      submainDiamMm: 50,
      submainLenM: 35,
      reqPressureMca: 12.2,
      shiftNum: 1,
      points: `${ox},${oy} ${ox + 140},${oy} ${ox + 135},${oy + 95} ${ox},${oy + 95}`,
      labelPos: { x: ox + 18, y: oy + 45 },
      subPos: { x: ox + 18, y: oy + 62 }
    });
    state.selectedBlockId = id;
    saveState("ADD_BLOCK", `Bloque ${id} agregado a la tabla`);
    renderAll();
    showToast(`Bloque ${id} agregado — edita sus hectáreas, cotas o dibújalo en el mapa`);
  };

  document.getElementById("btn-add-block-table").addEventListener("click", addNewBlockRow);
  document.getElementById("btn-add-block-side").addEventListener("click", addNewBlockRow);
}

/* ==========================================================================
   ACCIONES GLOBALES, EXPORTACIONES Y ARRANQUE
   ========================================================================== */

function downloadTextFile(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function openQuoteModal() {
  const sim = latestSim;
  const body = document.getElementById("quote-modal-body");
  body.innerHTML = `
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;background:var(--surface-low);padding:12px;border-radius:10px;border:1px solid var(--outline-variant);">
      <div>
        <strong>Proyecto:</strong> ${state.projectName.replace(/[<>&]/g, "")}<br>
        <strong>Superficie Total:</strong> ${sim.totalAreaHa} ha (${sim.blocks.length} bloques · ${sim.numShifts} turnos) · <strong>Cultivo:</strong> ${sim.crop.name}
      </div>
      <div class="tabular-nums" style="text-align:right;">
        <strong>Método:</strong> ${sim.method === "hazen" ? `Hazen-Williams (C=${sim.pipe.hazenC})` : `Darcy-Weisbach (${state.waterTempC} °C)`}<br>
        <strong>Uniformidad:</strong> <span style="color:var(--success);font-weight:700;">EU ${sim.globalEuPct}%</span> · Bomba: ${sim.pumpPowerKw} kW
      </div>
    </div>

    <div tabindex="0" role="region" aria-label="Resumen hidráulico por bloque" class="table-scroll-region">
      <table class="quote-table tabular-nums">
        <thead>
          <tr><th>Bloque</th><th>Área</th><th>Caudal</th><th>P. Válvula</th><th>P. Mínima</th><th>EU (%)</th><th>Qmin/Qmax</th></tr>
        </thead>
        <tbody>
          ${sim.blocks
            .map(
              (b) => `
            <tr>
              <td><strong>${b.name.replace(/[<>&]/g, "")}</strong> (T${b.shiftNum || 1})</td>
              <td>${b.areaHa} ha</td>
              <td>${b.flowLs} L/s</td>
              <td>${b.pValve} mca</td>
              <td>${b.pMinMca} mca</td>
              <td>${b.euExact}%</td>
              <td>${b.qRatioPct}%</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>

    <div tabindex="0" role="region" aria-label="Presupuesto detallado BOM" class="table-scroll-region">
      <table class="quote-table tabular-nums">
        <thead>
          <tr><th>Partida de Materiales (BOM)</th><th>Cantidad</th><th>Subtotal (USD)</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>Matriz ${sim.pipe.label}</td>
            <td>${sim.bom.mainlineMeters} m</td>
            <td>$${sim.bom.costMainlineUsd.toLocaleString("en-US")} USD</td>
          </tr>
          <tr>
            <td>Laterales ${sim.emitter.label} (DI ${state.emitterParams.lateralInnerMm} mm)</td>
            <td>${sim.bom.lateralMeters.toLocaleString("en-US")} m</td>
            <td>$${sim.bom.costLateralsUsd.toLocaleString("en-US")} USD</td>
          </tr>
          <tr>
            <td>Válvulas Hidráulicas, Cabezal y Accesorios</td>
            <td>1 gl</td>
            <td>$${sim.bom.costValvesFittingsUsd.toLocaleString("en-US")} USD</td>
          </tr>
          <tr style="font-weight:700;font-size:14px;background:var(--surface-low);">
            <td colspan="2">TOTAL PRESUPUESTO ESTIMADO</td>
            <td>$${sim.bom.totalBomUsd.toLocaleString("en-US")} USD</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
  document.getElementById("quote-dialog").showModal();
}

function openOutboxModal() {
  document.getElementById("outbox-list-body").innerHTML = (state.outboxQueue || [])
    .map(
      (ev) => `
      <tr>
        <td style="font-family:var(--font-mono);font-size:11px;">${ev.id}</td>
        <td><strong>${ev.action}</strong><br><span style="color:var(--on-surface-variant);">${ev.detail}</span></td>
        <td><span class="badge-pill" style="font-size:11px;background:var(--surface-high);">${ev.ts}</span></td>
      </tr>`
    )
    .join("");
  document.getElementById("check-simulate-offline").checked = state.offlineSimulated;
  document.getElementById("outbox-dialog").showModal();
}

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

function bindShellControls() {
  document.getElementById("theme-toggle-btn").addEventListener("click", toggleColorScheme);

  // Cambio de etapa desde barra superior O mini-tabs del panel derecho
  const setStep = (stepName, fromTopBar = false) => {
    state.activeStep = stepName;
    saveState();
    renderAll();
    if (fromTopBar && (state.viewPosture === "mobile" || (state.viewPosture === "auto" && window.innerWidth <= 820))) {
      document.getElementById("engineering-vars-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };
  document.querySelectorAll('[role="tab"]').forEach((tab, idx, arr) => {
    tab.addEventListener("click", () => setStep(tab.dataset.step, true));
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const next = arr[(idx + (e.key === "ArrowRight" ? 1 : -1) + arr.length) % arr.length];
        setStep(next.dataset.step, false);
        next.focus();
      }
    });
  });
  document.querySelectorAll(".mini-step-btn").forEach((b) => {
    b.addEventListener("click", () => setStep(b.dataset.miniStep, false));
  });

  // Selector de formato visual (Auto | Móvil | Tablet | PC) — Siempre accesible
  const setPosture = (targetPosture) => {
    state.viewPosture = targetPosture;
    state.postureSchema = "v2.1";
    saveState();
    renderAll();
    const labels = { auto: "Automática Responsiva", mobile: "Móvil (1 Columna)", tablet: "Tablet (2 Columnas)", studio: "PC Estudio (3 Columnas)" };
    showToast(`Vista cambiada a: ${labels[targetPosture] || targetPosture}`);
  };
  document.querySelectorAll(".posture-btn").forEach((btn) => {
    btn.addEventListener("click", () => setPosture(btn.dataset.postureTarget));
  });
  document.getElementById("btn-return-pc")?.addEventListener("click", () => setPosture("auto"));

  // Menú rápido móvil de salto a secciones
  const setGisDrawerOpen = (open) => {
    const sidebar = document.getElementById("gis-sidebar");
    if (!sidebar) return;
    sidebar.classList.toggle("is-drawer-open", open);
    document.querySelectorAll(".layers-drawer-trigger").forEach((btn) => {
      btn.setAttribute("aria-expanded", String(open));
      btn.classList.toggle("is-active", open);
    });
  };

  document.querySelectorAll(".mob-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.jumpTarget;
      if (targetId === "gis-sidebar") {
        setGisDrawerOpen(true);
      }
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // Herramientas de lienzo
  document.getElementById("btn-draw-block").addEventListener("click", () => {
    drawingVertices = [];
    state.toolMode = state.toolMode === "draw-block" ? "inspect" : "draw-block";
    renderAll();
  });
  document.getElementById("btn-finish-draw").addEventListener("click", finishDrawingBlock);
  document.getElementById("btn-cancel-mode").addEventListener("click", () => {
    drawingVertices = [];
    state.toolMode = "inspect";
    renderAll();
  });

  document.getElementById("btn-gps-capture").addEventListener("click", () => {
    state.toolMode = state.toolMode === "gps-capture" ? "inspect" : "gps-capture";
    renderAll();
  });
  document.getElementById("btn-move-valve").addEventListener("click", () => {
    state.toolMode = state.toolMode === "move-valve" ? "inspect" : "move-valve";
    renderAll();
  });

  // Nuevo lienzo en blanco vs Restaurar caso base
  document.getElementById("btn-new-blank").addEventListener("click", () => {
    const base = structuredClone(DEFAULT_PROJECT_STATE);
    base.projectName = "Nuevo Proyecto de Riego";
    base.cadOverlay = null;
    base.gpsWaypoints = [];
    base.blocks = [
      {
        id: "B-01",
        name: "Sector 01",
        areaHa: 1.0,
        valveId: "V1",
        inletElevM: 958.0,
        lateralLenM: 50,
        slopeDeltaM: 0.0,
        submainDiamMm: 50,
        submainLenM: 30,
        reqPressureMca: 12.0,
        shiftNum: 1,
        points: "160,110 500,110 500,280 160,280",
        labelPos: { x: 295, y: 190 },
        subPos: { x: 295, y: 208 }
      }
    ];
    state = base;
    viewBox = { x: 0, y: 0, w: 680, h: 410 };
    saveState("NEW_BLANK_PROJECT", "Lienzo limpio iniciado para diseño desde cero");
    renderAll();
    showToast("Proyecto en blanco listo: importa tu DWG/DXF, dibuja bloques o ingresa variables");
  });

  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    state = structuredClone(DEFAULT_PROJECT_STATE);
    viewBox = { x: 0, y: 0, w: 680, h: 410 };
    saveState("RESET_DEMO", "Caso base Fundo San José restaurado");
    renderAll();
    showToast("Caso base restaurado");
  });

  // Auto-Optimizar
  document.getElementById("btn-auto-optimize").addEventListener("click", () => {
    // Escalar diámetro interno un 20% y ajustar presión de cabezal según déficit máximo
    const deficit = Math.max(
      2.0,
      ...latestSim.blocks.map((b) => (b.reqPressureMca + 1.5) - b.pMinMca)
    );
    state.pipeParams.innerMm = Number((Number(state.pipeParams.innerMm) * 1.15).toFixed(1));
    state.pipeParams.nominalMm = Math.round(state.pipeParams.innerMm * 1.08);
    state.pumpPressureMca = Number((Number(state.pumpPressureMca) + Math.max(0, deficit)).toFixed(1));
    state.pipeId = "custom";
    saveState("AUTO_OPTIMIZE", `Red optimizada: DI ${state.pipeParams.innerMm} mm, P cabezal ${state.pumpPressureMca} mca`);
    renderAll();
    showToast(`Red optimizada automáticamente · EU ${latestSim.globalEuPct}%`);
  });

  // Capas y Sidebar
  document.querySelectorAll("[data-layer-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.layerToggle;
      state.layers[k] = !state.layers[k];
      saveState();
      renderAll();
    });
  });
  const toggleGisDrawer = () => {
    const sidebar = document.getElementById("gis-sidebar");
    const nextOpen = !sidebar.classList.contains("is-drawer-open");
    setGisDrawerOpen(nextOpen);
    if (nextOpen) {
      sidebar.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };
  document.getElementById("btn-toggle-layers-drawer").addEventListener("click", toggleGisDrawer);
  document.getElementById("btn-toggle-layers-top")?.addEventListener("click", toggleGisDrawer);
  document.getElementById("btn-close-gis-drawer")?.addEventListener("click", () => setGisDrawerOpen(false));
  document.getElementById("sidebar-block-list").addEventListener("click", (e) => {
    const item = e.target.closest("[data-select-block]");
    if (item) {
      state.selectedBlockId = item.dataset.selectBlock;
      renderAll();
    }
  });

  // Botones de Cálculo y Exportación (.DXF, .INP, GeoJSON, PDF)
  document.getElementById("btn-run-epanet").addEventListener("click", () => {
    renderAll();
    showToast(`Cálculo convergente (${latestSim.method.toUpperCase()}): EU ${latestSim.globalEuPct}% · Q=${latestSim.totalFlowLs} L/s`);
  });

  const exportDxfNow = () => {
    const dxf = exportProjectToDxf(state, latestSim);
    const safeName = state.projectName.replace(/[^a-zA-Z0-9_-]+/g, "_") || "Proyecto_RiegoApp";
    downloadTextFile(`${safeName}_Red_Hidraulica.dxf`, dxf, "application/dxf");
    showToast("Plano AutoCAD .DXF exportado con bloques, matriz y válvulas");
  };
  document.getElementById("btn-export-dxf-top").addEventListener("click", exportDxfNow);
  document.getElementById("btn-download-dxf").addEventListener("click", exportDxfNow);

  document.getElementById("btn-download-inp").addEventListener("click", () => {
    const safeName = state.projectName.replace(/[^a-zA-Z0-9_-]+/g, "_") || "Proyecto_RiegoApp";
    downloadTextFile(`${safeName}_EPANET22.inp`, generateEpanetInp(state, latestSim));
    showToast("Modelo hidráulico .INP (US EPA EPANET 2.2) descargado");
  });

  document.getElementById("btn-download-geojson").addEventListener("click", () => {
    const features = latestSim.blocks.map((b) => ({
      type: "Feature",
      properties: { id: b.id, name: b.name, area_ha: b.areaHa, eu_pct: b.euExact, p_min_mca: b.pMinMca, flow_ls: b.flowLs },
      geometry: {
        type: "Polygon",
        coordinates: [b.points.split(/\s+/).map((p) => {
          const [px, py] = p.split(",").map(Number);
          return [-71.254 + px * 0.000012, -32.892 - py * 0.000012];
        })]
      }
    }));
    downloadTextFile("RiegoApp_Sectores.geojson", JSON.stringify({ type: "FeatureCollection", features }, null, 2), "application/geo+json");
  });

  document.getElementById("btn-export-pdf-top").addEventListener("click", openQuoteModal);
  document.getElementById("btn-export-pdf-bom").addEventListener("click", openQuoteModal);
  document.getElementById("btn-print-quote").addEventListener("click", () => window.print());

  document.getElementById("sync-status-btn").addEventListener("click", openOutboxModal);
  document.getElementById("check-simulate-offline").addEventListener("change", (e) => {
    state.offlineSimulated = e.target.checked;
    saveState("TOGGLE_OFFLINE", state.offlineSimulated ? "Modo rural sin cobertura activo" : "Cobertura restaurada");
    renderAll();
    openOutboxModal();
  });
  document.getElementById("btn-sync-now").addEventListener("click", () => {
    state.offlineSimulated = false;
    state.outboxQueue = (state.outboxQueue || []).map((ev) => ({ ...ev, ts: "Sincronizado Cloud" }));
    saveState("SYNC_POSTGIS", "Cola sincronizada con PostGIS Cloud");
    renderAll();
    openOutboxModal();
    showToast("Cola Offline sincronizada");
  });
}

populateCatalogSelects();
updateThemeButtonUI();
bindCanvasEvents();
bindCadImporterModal();
bindVariableInputs();
bindShellControls();
setupDialogLightDismissFallback();
renderAll();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
