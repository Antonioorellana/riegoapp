/**
 * RiegoApp v2.0 — Motor Universal de Importación y Exportación CAD / GIS
 * Soporta:
 * - .DWG (AutoCAD Binario nativo R13–R2026 vía @mlightcad/libredwg-web WebAssembly)
 * - .DXF (AutoCAD ASCII R12–R2026 + fallback binario WASM)
 * - .GeoJSON / .JSON (QGIS / ArcGIS / PostGIS)
 * - .KML (Google Earth Pro)
 * - .CSV / .TXT (Levantamiento Topográfico Estación Total / GNSS RTK: ID, Este, Norte, Cota, Capa)
 * - Exportador .DXF R2000+ multicapa de la red hidráulica diseñada
 */

const LIBREDWG_ESM_URL = "https://cdn.jsdelivr.net/npm/@mlightcad/libredwg-web@0.10.4/dist/libredwg-web.js";
const LIBREDWG_WASM_DIR = "https://cdn.jsdelivr.net/npm/@mlightcad/libredwg-web@0.10.4/wasm/";

let libreDwgInstancePromise = null;

async function getLibreDwg(onProgress) {
  if (!libreDwgInstancePromise) {
    if (onProgress) onProgress("Cargando motor WebAssembly AutoCAD LibreDWG...");
    libreDwgInstancePromise = import(LIBREDWG_ESM_URL).then(async (mod) => {
      const LibreDwg = mod.LibreDwg || mod.default?.LibreDwg;
      const Dwg_File_Type = mod.Dwg_File_Type ?? { DWG: 0, DXF: 1 };
      const instance = await LibreDwg.create(LIBREDWG_WASM_DIR);
      return { instance, Dwg_File_Type };
    });
  }
  return libreDwgInstancePromise;
}

/**
 * Calcula área planar mediante fórmula de Gauss (Shoelace) en unidades cuadradas del plano.
 */
export function computePolygonAreaSqUnits(pts) {
  if (!pts || pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    sum += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return Math.abs(sum) / 2;
}

/**
 * Calcula longitud total de una polilínea en unidades del plano.
 */
export function computePolylineLengthUnits(pts, closed = false) {
  if (!pts || pts.length < 2) return 0;
  let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    len += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
  }
  if (closed && pts.length > 2) {
    len += Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y);
  }
  return len;
}

/**
 * Clasifica automáticamente el rol sugerido de una capa CAD según su nombre y geometría.
 */
export function suggestLayerRole(layerName, stats) {
  const n = (layerName || "").toLowerCase();
  if (/curv|contour|nivel|cota|topo|elev|cn/.test(n)) return "contours";
  if (/bloq|cuartel|sector|sub[_\-\s]?area|lote|parcel|riego|predio|polig/.test(n)) return "blocks";
  if (/matriz|main|impuls|primar|aduc|dpv4|dpv6|dpv10/.test(n)) return "mainline";
  if (/terc|submain|colect|porta|dpv3|lat/.test(n)) return "tertiaries";
  if (/valv|cabezal|bomba|pozo|fuente|hidrant|ayuda|pto|rtk/.test(n)) return "valves";

  if (stats.closedPolygons > 0 && stats.openPolylines === 0) return "blocks";
  if (stats.points > 0 && stats.closedPolygons === 0 && stats.openPolylines === 0) return "valves";
  return "reference";
}

/**
 * Resume capas y límites espaciales (bounding box) a partir de entidades normalizadas.
 */
function summarizeParsedCad(format, fileName, entities) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  const layerMap = new Map();

  const registerPt = (x, y, z = 0) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (Number.isFinite(z) && z !== 0) {
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
  };

  const validEntities = [];
  for (const ent of entities) {
    const layer = (ent.layer || "0").trim() || "0";
    if (!layerMap.has(layer)) {
      layerMap.set(layer, {
        name: layer,
        total: 0,
        closedPolygons: 0,
        openPolylines: 0,
        points: 0,
        texts: 0
      });
    }
    const st = layerMap.get(layer);

    if (ent.kind === "polyline" && Array.isArray(ent.vertices) && ent.vertices.length >= 2) {
      ent.vertices.forEach((v) => registerPt(v.x, v.y, v.z ?? ent.elevation ?? 0));
      // Detectar cierre implícito si primer y último vértice coinciden
      const first = ent.vertices[0];
      const last = ent.vertices[ent.vertices.length - 1];
      const distClose = Math.hypot(first.x - last.x, first.y - last.y);
      const isClosed = Boolean(ent.closed || (ent.vertices.length >= 4 && distClose < 0.25));
      ent.closed = isClosed;
      st.total++;
      if (isClosed && ent.vertices.length >= 3) st.closedPolygons++;
      else st.openPolylines++;
      validEntities.push({ ...ent, layer });
    } else if (ent.kind === "point" && Number.isFinite(ent.x) && Number.isFinite(ent.y)) {
      registerPt(ent.x, ent.y, ent.z ?? 0);
      st.total++;
      st.points++;
      validEntities.push({ ...ent, layer });
    } else if (ent.kind === "text" && Number.isFinite(ent.x) && Number.isFinite(ent.y)) {
      registerPt(ent.x, ent.y, ent.z ?? 0);
      st.total++;
      st.texts++;
      validEntities.push({ ...ent, layer });
    }
  }

  if (!Number.isFinite(minX) || validEntities.length === 0) {
    throw new Error("No se encontraron geometrías vectoriales válidas (polilíneas, líneas o puntos) en el archivo.");
  }

  if (!Number.isFinite(minZ)) {
    minZ = 956.0;
    maxZ = 963.0;
  }

  // Sugerir escala de unidades si el dibujo viene en milímetros (ej. ancho > 50,000 sin ser coordenadas UTM)
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const maxSpan = Math.max(spanX, spanY);
  let suggestedUnitScale = 1.0; // metros por defecto
  if (maxSpan > 25000 && minX >= -1000 && minX < 100000) {
    suggestedUnitScale = 0.001; // Probablemente dibujado en mm
  }

  const layers = Array.from(layerMap.values())
    .filter((l) => l.total > 0)
    .map((l) => ({
      ...l,
      suggestedRole: suggestLayerRole(l.name, l)
    }));

  return {
    format,
    fileName,
    entities: validEntities,
    layers,
    suggestedUnitScale,
    bounds: { minX, minY, maxX, maxY, minZ, maxZ, spanX, spanY }
  };
}

/* ==========================================================================
   1. PARSER NATIVO ASCII DXF (AutoCAD R12 – R2026)
   ========================================================================== */

export function parseAsciiDxf(text, fileName = "plano.dxf") {
  const rawLines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const pairs = [];
  for (let i = 0; i + 1 < rawLines.length; i += 2) {
    const code = parseInt(rawLines[i].trim(), 10);
    if (!Number.isNaN(code)) {
      pairs.push([code, rawLines[i + 1].trim()]);
    }
  }

  // Ubicar sección ENTITIES (si existe; algunos DXF minimalistas exportan entidades directas)
  let startIdx = 0;
  for (let i = 0; i < pairs.length - 1; i++) {
    if (pairs[i][0] === 0 && pairs[i][1] === "SECTION" && pairs[i + 1][0] === 2 && pairs[i + 1][1].toUpperCase() === "ENTITIES") {
      startIdx = i + 2;
      break;
    }
  }

  const entities = [];
  let i = startIdx;

  while (i < pairs.length) {
    const [code, val] = pairs[i];
    if (code === 0 && val === "ENDSEC") break;
    if (code !== 0) {
      i++;
      continue;
    }

    const type = val.toUpperCase();
    i++;

    if (type === "LWPOLYLINE") {
      let layer = "0", flag = 0, elev = 0;
      const vertices = [];
      let curV = null;
      while (i < pairs.length && pairs[i][0] !== 0) {
        const [c, v] = pairs[i];
        if (c === 8) layer = v;
        else if (c === 70) flag = parseInt(v, 10) || 0;
        else if (c === 38) elev = parseFloat(v) || 0;
        else if (c === 10) {
          if (curV) vertices.push(curV);
          curV = { x: parseFloat(v) || 0, y: 0, z: elev };
        } else if (c === 20 && curV) {
          curV.y = parseFloat(v) || 0;
        }
        i++;
      }
      if (curV) vertices.push(curV);
      vertices.forEach((pt) => { pt.z = elev; });
      if (vertices.length >= 2) {
        entities.push({ kind: "polyline", layer, closed: (flag & 1) === 1, elevation: elev, vertices });
      }
    } else if (type === "POLYLINE") {
      let layer = "0", flag = 0, elev = 0;
      while (i < pairs.length && pairs[i][0] !== 0) {
        const [c, v] = pairs[i];
        if (c === 8) layer = v;
        else if (c === 70) flag = parseInt(v, 10) || 0;
        else if (c === 30) elev = parseFloat(v) || 0;
        i++;
      }
      const vertices = [];
      while (i < pairs.length) {
        if (pairs[i][0] === 0 && pairs[i][1].toUpperCase() === "VERTEX") {
          i++;
          let vx = 0, vy = 0, vz = elev;
          while (i < pairs.length && pairs[i][0] !== 0) {
            const [c, v] = pairs[i];
            if (c === 10) vx = parseFloat(v) || 0;
            else if (c === 20) vy = parseFloat(v) || 0;
            else if (c === 30) vz = parseFloat(v) || elev;
            i++;
          }
          vertices.push({ x: vx, y: vy, z: vz });
        } else if (pairs[i][0] === 0 && pairs[i][1].toUpperCase() === "SEQEND") {
          i++;
          while (i < pairs.length && pairs[i][0] !== 0) i++;
          break;
        } else {
          break;
        }
      }
      if (vertices.length >= 2) {
        entities.push({
          kind: "polyline",
          layer,
          closed: (flag & 1) === 1,
          elevation: vertices[0]?.z ?? elev,
          vertices
        });
      }
    } else if (type === "LINE") {
      let layer = "0", x1 = 0, y1 = 0, z1 = 0, x2 = 0, y2 = 0, z2 = 0;
      while (i < pairs.length && pairs[i][0] !== 0) {
        const [c, v] = pairs[i];
        if (c === 8) layer = v;
        else if (c === 10) x1 = parseFloat(v) || 0;
        else if (c === 20) y1 = parseFloat(v) || 0;
        else if (c === 30) z1 = parseFloat(v) || 0;
        else if (c === 11) x2 = parseFloat(v) || 0;
        else if (c === 21) y2 = parseFloat(v) || 0;
        else if (c === 31) z2 = parseFloat(v) || 0;
        i++;
      }
      entities.push({
        kind: "polyline",
        layer,
        closed: false,
        elevation: (z1 + z2) / 2,
        vertices: [{ x: x1, y: y1, z: z1 }, { x: x2, y: y2, z: z2 }]
      });
    } else if (type === "CIRCLE" || type === "POINT" || type === "INSERT") {
      let layer = "0", x = 0, y = 0, z = 0, name = type;
      while (i < pairs.length && pairs[i][0] !== 0) {
        const [c, v] = pairs[i];
        if (c === 8) layer = v;
        else if (c === 2) name = v;
        else if (c === 10) x = parseFloat(v) || 0;
        else if (c === 20) y = parseFloat(v) || 0;
        else if (c === 30) z = parseFloat(v) || 0;
        i++;
      }
      entities.push({ kind: "point", layer, x, y, z, label: name });
    } else if (type === "TEXT" || type === "MTEXT") {
      let layer = "0", x = 0, y = 0, z = 0, str = "";
      while (i < pairs.length && pairs[i][0] !== 0) {
        const [c, v] = pairs[i];
        if (c === 8) layer = v;
        else if (c === 10) x = parseFloat(v) || 0;
        else if (c === 20) y = parseFloat(v) || 0;
        else if (c === 30) z = parseFloat(v) || 0;
        else if (c === 1 || c === 3) str += v;
        i++;
      }
      const cleanStr = str.replace(/\\P/g, " ").replace(/\{|\}/g, "").trim();
      if (cleanStr) {
        entities.push({ kind: "text", layer, x, y, z, text: cleanStr });
      }
    } else if (type === "SPLINE") {
      let layer = "0", flag = 0;
      const vertices = [];
      let curV = null;
      while (i < pairs.length && pairs[i][0] !== 0) {
        const [c, v] = pairs[i];
        if (c === 8) layer = v;
        else if (c === 70) flag = parseInt(v, 10) || 0;
        else if (c === 10 || c === 11) {
          if (curV) vertices.push(curV);
          curV = { x: parseFloat(v) || 0, y: 0, z: 0 };
        } else if ((c === 20 || c === 21) && curV) curV.y = parseFloat(v) || 0;
        else if ((c === 30 || c === 31) && curV) curV.z = parseFloat(v) || 0;
        i++;
      }
      if (curV) vertices.push(curV);
      if (vertices.length >= 2) {
        entities.push({ kind: "polyline", layer, closed: (flag & 1) === 1, elevation: vertices[0]?.z || 0, vertices });
      }
    } else {
      while (i < pairs.length && pairs[i][0] !== 0) i++;
    }
  }

  return summarizeParsedCad("DXF", fileName, entities);
}

/* ==========================================================================
   2. PARSER BINARIO .DWG (AutoCAD Nativo vía LibreDWG WebAssembly)
   ========================================================================== */

async function parseDwgBuffer(arrayBuffer, fileName, isDxfBinary = false, onProgress) {
  const { instance, Dwg_File_Type } = await getLibreDwg(onProgress);
  if (onProgress) onProgress(`Decodificando entidades AutoCAD en ${fileName}...`);

  const fileType = isDxfBinary ? Dwg_File_Type.DXF : Dwg_File_Type.DWG;
  const ptr = instance.dwg_read_data(arrayBuffer, fileType);
  if (!ptr) {
    throw new Error("No fue posible leer la estructura interna DWG. Si el archivo usa cifrado propietario reciente, guárdalo como AutoCAD DXF o DWG 2018.");
  }

  let db;
  try {
    db = instance.convert(ptr);
  } finally {
    instance.dwg_free(ptr);
  }

  const entities = [];
  for (const e of db?.entities || []) {
    const layer = e.layer || "0";
    const t = (e.type || "").toUpperCase();

    if (t === "LWPOLYLINE" && Array.isArray(e.vertices)) {
      const elev = Number(e.elevation) || 0;
      entities.push({
        kind: "polyline",
        layer,
        closed: ((e.flag || 0) & 1) === 1,
        elevation: elev,
        vertices: e.vertices.map((v) => ({ x: Number(v.x) || 0, y: Number(v.y) || 0, z: elev }))
      });
    } else if ((t === "POLYLINE2D" || t === "POLYLINE3D" || t === "POLYLINE") && Array.isArray(e.vertices)) {
      const elev = Number(e.elevation) || 0;
      entities.push({
        kind: "polyline",
        layer,
        closed: ((e.flag || 0) & 1) === 1,
        elevation: elev,
        vertices: e.vertices.map((v) => ({
          x: Number(v.x ?? v.point?.x) || 0,
          y: Number(v.y ?? v.point?.y) || 0,
          z: Number(v.z ?? v.point?.z ?? elev) || 0
        }))
      });
    } else if (t === "LINE" && e.startPoint && e.endPoint) {
      entities.push({
        kind: "polyline",
        layer,
        closed: false,
        elevation: ((Number(e.startPoint.z) || 0) + (Number(e.endPoint.z) || 0)) / 2,
        vertices: [
          { x: Number(e.startPoint.x) || 0, y: Number(e.startPoint.y) || 0, z: Number(e.startPoint.z) || 0 },
          { x: Number(e.endPoint.x) || 0, y: Number(e.endPoint.y) || 0, z: Number(e.endPoint.z) || 0 }
        ]
      });
    } else if (t === "SPLINE") {
      const pts = e.fitPoints?.length ? e.fitPoints : e.controlPoints || [];
      if (pts.length >= 2) {
        entities.push({
          kind: "polyline",
          layer,
          closed: Boolean(e.closed || ((e.flag || 0) & 1) === 1),
          elevation: Number(pts[0]?.z) || 0,
          vertices: pts.map((p) => ({ x: Number(p.x) || 0, y: Number(p.y) || 0, z: Number(p.z) || 0 }))
        });
      }
    } else if (t === "CIRCLE" || t === "POINT" || t === "INSERT") {
      const p = e.center || e.position || e.insertionPoint;
      if (p) {
        entities.push({
          kind: "point",
          layer,
          x: Number(p.x) || 0,
          y: Number(p.y) || 0,
          z: Number(p.z) || 0,
          label: e.name || t
        });
      }
    } else if (t === "TEXT" || t === "MTEXT") {
      const p = e.startPoint || e.insertionPoint || e.endPoint;
      const rawTxt = String(e.text || "").replace(/\\P/g, " ").replace(/\{|\}/g, "").trim();
      if (p && rawTxt) {
        entities.push({
          kind: "text",
          layer,
          x: Number(p.x) || 0,
          y: Number(p.y) || 0,
          z: Number(p.z) || 0,
          text: rawTxt
        });
      }
    }
  }

  return summarizeParsedCad(isDxfBinary ? "DXF Binario" : "DWG AutoCAD", fileName, entities);
}

/* ==========================================================================
   3. PARSERS GIS: GEOJSON, KML (Google Earth) Y CSV/TXT TOPOGRÁFICO
   ========================================================================== */

function projectLonLatIfGeographic(coordsList) {
  // Si parece longitud/latitud WGS84 (-180..180, -90..90), proyectar a metros UTM aproximados locales
  const sample = coordsList[0];
  if (!sample) return (x, y) => ({ x, y });
  const isGeo = Math.abs(sample[0]) <= 180 && Math.abs(sample[1]) <= 90;
  if (!isGeo) return (x, y) => ({ x, y });

  const lat0Rad = (sample[1] * Math.PI) / 180;
  const mPerDegLat = 111132.92;
  const mPerDegLon = 111412.84 * Math.cos(lat0Rad);
  const lon0 = sample[0];
  const lat0 = sample[1];
  return (lon, lat) => ({
    x: Number(((lon - lon0) * mPerDegLon).toFixed(3)),
    y: Number(((lat - lat0) * mPerDegLat).toFixed(3))
  });
}

function parseGeoJsonText(text, fileName) {
  const obj = JSON.parse(text);
  const features = obj.type === "FeatureCollection" ? obj.features : obj.type === "Feature" ? [obj] : [{ type: "Feature", properties: {}, geometry: obj }];

  const rawSample = [];
  const collectSample = (c) => {
    if (Array.isArray(c) && typeof c[0] === "number") rawSample.push(c);
    else if (Array.isArray(c)) c.forEach(collectSample);
  };
  features.forEach((f) => collectSample(f?.geometry?.coordinates));
  const proj = projectLonLatIfGeographic(rawSample);

  const entities = [];
  for (const f of features) {
    const g = f?.geometry;
    if (!g) continue;
    const props = f.properties || {};
    const layer = String(props.layer || props.capa || props.tipo || g.type || "GIS_CAPA");
    const elev = Number(props.elevation ?? props.cota ?? props.z ?? 0) || 0;

    if (g.type === "Polygon") {
      const ring = g.coordinates?.[0] || [];
      const vertices = ring.map((c) => ({ ...proj(c[0], c[1]), z: Number(c[2] ?? elev) || 0 }));
      entities.push({ kind: "polyline", layer, closed: true, elevation: elev, vertices });
    } else if (g.type === "MultiPolygon") {
      for (const poly of g.coordinates || []) {
        const ring = poly?.[0] || [];
        const vertices = ring.map((c) => ({ ...proj(c[0], c[1]), z: Number(c[2] ?? elev) || 0 }));
        entities.push({ kind: "polyline", layer, closed: true, elevation: elev, vertices });
      }
    } else if (g.type === "LineString") {
      const vertices = (g.coordinates || []).map((c) => ({ ...proj(c[0], c[1]), z: Number(c[2] ?? elev) || 0 }));
      entities.push({ kind: "polyline", layer, closed: false, elevation: elev, vertices });
    } else if (g.type === "MultiLineString") {
      for (const line of g.coordinates || []) {
        const vertices = line.map((c) => ({ ...proj(c[0], c[1]), z: Number(c[2] ?? elev) || 0 }));
        entities.push({ kind: "polyline", layer, closed: false, elevation: elev, vertices });
      }
    } else if (g.type === "Point" && Array.isArray(g.coordinates)) {
      const pt = proj(g.coordinates[0], g.coordinates[1]);
      entities.push({ kind: "point", layer, x: pt.x, y: pt.y, z: Number(g.coordinates[2] ?? elev) || 0, label: String(props.name || props.id || "PTO") });
    }
  }
  return summarizeParsedCad("GeoJSON", fileName, entities);
}

function parseKmlText(text, fileName) {
  const doc = new DOMParser().parseFromString(text, "text/xml");
  const placemarks = Array.from(doc.getElementsByTagName("Placemark"));
  const allLonLat = [];

  const parseCoordsTag = (str) =>
    str
      .trim()
      .split(/\s+/)
      .map((tok) => tok.split(",").map(Number))
      .filter((arr) => arr.length >= 2 && Number.isFinite(arr[0]) && Number.isFinite(arr[1]));

  const rawItems = [];
  for (const pm of placemarks) {
    const name = pm.getElementsByTagName("name")[0]?.textContent?.trim() || "KML";
    const folderName = pm.parentElement?.tagName === "Folder" ? pm.parentElement.getElementsByTagName("name")[0]?.textContent?.trim() : null;
    const poly = pm.getElementsByTagName("Polygon")[0];
    const line = pm.getElementsByTagName("LineString")[0];
    const point = pm.getElementsByTagName("Point")[0];

    if (poly) {
      const coords = parseCoordsTag(poly.getElementsByTagName("coordinates")[0]?.textContent || "");
      coords.forEach((c) => allLonLat.push(c));
      rawItems.push({ kind: "poly", layer: folderName || "BLOQUES_KML", name, coords });
    } else if (line) {
      const coords = parseCoordsTag(line.getElementsByTagName("coordinates")[0]?.textContent || "");
      coords.forEach((c) => allLonLat.push(c));
      rawItems.push({ kind: "line", layer: folderName || "TUBERIAS_KML", name, coords });
    } else if (point) {
      const coords = parseCoordsTag(point.getElementsByTagName("coordinates")[0]?.textContent || "");
      coords.forEach((c) => allLonLat.push(c));
      if (coords[0]) rawItems.push({ kind: "pt", layer: folderName || "VALVULAS_KML", name, coord: coords[0] });
    }
  }

  const proj = projectLonLatIfGeographic(allLonLat);
  const entities = rawItems.map((it) => {
    if (it.kind === "poly" || it.kind === "line") {
      return {
        kind: "polyline",
        layer: it.layer,
        closed: it.kind === "poly",
        elevation: it.coords[0]?.[2] || 958,
        vertices: it.coords.map((c) => ({ ...proj(c[0], c[1]), z: c[2] || 958 }))
      };
    }
    const p = proj(it.coord[0], it.coord[1]);
    return { kind: "point", layer: it.layer, x: p.x, y: p.y, z: it.coord[2] || 958, label: it.name };
  });

  return summarizeParsedCad("KML Google Earth", fileName, entities);
}

function parseSurveyCsvText(text, fileName) {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean);
  const entities = [];
  for (const line of lines) {
    if (line.startsWith("#") || /^[a-zA-Z_]+[,;\t][a-zA-Z_]+/.test(line)) continue;
    const cols = line.split(/[,;\t]+/).map((s) => s.trim());
    if (cols.length < 2) continue;

    // Formatos soportados: (X, Y, Z, Codigo) o (ID, X, Y, Z, Codigo)
    let id = "PTO", x, y, z = 958.0, layer = "TOPOGRAFIA_RTK";
    const n0 = Number(cols[0]);
    const n1 = Number(cols[1]);
    const n2 = Number(cols[2]);

    if (!Number.isFinite(n0) && Number.isFinite(n1) && Number.isFinite(n2)) {
      id = cols[0];
      x = n1;
      y = n2;
      z = Number.isFinite(Number(cols[3])) ? Number(cols[3]) : 958.0;
      layer = cols[4] || "TOPOGRAFIA_RTK";
    } else if (Number.isFinite(n0) && Number.isFinite(n1)) {
      x = n0;
      y = n1;
      z = Number.isFinite(n2) ? n2 : 958.0;
      layer = cols[3] || "TOPOGRAFIA_RTK";
      id = `P-${entities.length + 1}`;
    } else {
      continue;
    }
    entities.push({ kind: "point", layer, x, y, z, label: id });
  }
  return summarizeParsedCad("CSV Topográfico", fileName, entities);
}

/* ==========================================================================
   PUNTO DE ENTRADA UNIFICADO PARA ARCHIVOS DEL USUARIO
   ========================================================================== */

export async function parseCadOrGisFile(file, onProgress) {
  const name = file.name || "archivo";
  const ext = name.split(".").pop().toLowerCase();

  if (ext === "dwg") {
    const buf = await file.arrayBuffer();
    return parseDwgBuffer(buf, name, false, onProgress);
  }

  if (ext === "dxf") {
    const buf = await file.arrayBuffer();
    const headBytes = new Uint8Array(buf.slice(0, 32));
    const headStr = new TextDecoder("utf-8", { fatal: false }).decode(headBytes);
    if (headStr.startsWith("AutoCAD Binary DXF")) {
      return parseDwgBuffer(buf, name, true, onProgress);
    }
    const text = new TextDecoder("utf-8", { fatal: false }).decode(buf);
    return parseAsciiDxf(text, name);
  }

  if (ext === "geojson" || ext === "json") {
    const text = await file.text();
    return parseGeoJsonText(text, name);
  }

  if (ext === "kml") {
    const text = await file.text();
    return parseKmlText(text, name);
  }

  if (ext === "csv" || ext === "txt") {
    const text = await file.text();
    return parseSurveyCsvText(text, name);
  }

  throw new Error(`Formato .${ext} no reconocido. Usa archivos .DWG, .DXF, .GeoJSON, .KML o .CSV.`);
}

/* ==========================================================================
   CONVERSIÓN DEL PLANO CAD A PROYECTO HIDRÁULICO ACTIVO EN RIEGOAPP
   ========================================================================== */

export function applyCadToProjectState(parsedCad, layerRoles, unitScaleMeters, prevState) {
  const { bounds, entities } = parsedCad;
  const pad = 38;
  const targetW = 680 - pad * 2;
  const targetH = 410 - pad * 2;
  const spanX = Math.max(1e-3, bounds.spanX);
  const spanY = Math.max(1e-3, bounds.spanY);
  const fitScale = Math.min(targetW / spanX, targetH / spanY);

  const offsetX = pad + (targetW - spanX * fitScale) / 2;
  const offsetY = pad + (targetH - spanY * fitScale) / 2;

  // En CAD el eje Y crece hacia el Norte (arriba); en SVG crece hacia abajo
  const toSvg = (wx, wy) => ({
    x: Number((offsetX + (wx - bounds.minX) * fitScale).toFixed(1)),
    y: Number((410 - (offsetY + (wy - bounds.minY) * fitScale)).toFixed(1))
  });

  const metersPerSvgPx = unitScaleMeters / fitScale;

  const newBlocks = [];
  const customContours = [];
  const customMainlines = [];
  const customTertiaries = [];
  const customReferences = [];
  const importedValves = [];
  const importedWaypoints = [];
  const cadTexts = [];

  for (const ent of entities) {
    const role = layerRoles[ent.layer] || "reference";

    if (ent.kind === "text") {
      const p = toSvg(ent.x, ent.y);
      cadTexts.push({ x: p.x, y: p.y, text: ent.text.slice(0, 28) });
      continue;
    }

    if (ent.kind === "point") {
      const p = toSvg(ent.x, ent.y);
      const z = ent.z && ent.z !== 0 ? Number(ent.z.toFixed(2)) : 958.4;
      if (role === "valves") {
        importedValves.push({ x: p.x, y: p.y, elevM: z, label: ent.label });
      } else {
        importedWaypoints.push({
          id: `P-${importedWaypoints.length + 1}`,
          x: p.x,
          y: p.y,
          elevM: z,
          accCm: 1.5
        });
      }
      continue;
    }

    if (ent.kind === "polyline") {
      const svgPts = ent.vertices.map((v) => toSvg(v.x, v.y));
      const dPath =
        "M " +
        svgPts.map((p) => `${p.x} ${p.y}`).join(" L ") +
        (ent.closed ? " Z" : "");

      const realLenM = computePolylineLengthUnits(ent.vertices, ent.closed) * unitScaleMeters;
      const zValues = ent.vertices.map((v) => v.z).filter((z) => Number.isFinite(z) && z !== 0);
      const avgZ = zValues.length
        ? zValues.reduce((a, b) => a + b, 0) / zValues.length
        : ent.elevation && ent.elevation !== 0
          ? ent.elevation
          : 958.5;

      if (role === "blocks" && (ent.closed || ent.vertices.length >= 3)) {
        const areaM2 = computePolygonAreaSqUnits(ent.vertices) * unitScaleMeters * unitScaleMeters;
        const areaHa = Math.max(0.05, Number((areaM2 / 10000).toFixed(2)));
        const cx = Number((svgPts.reduce((s, p) => s + p.x, 0) / svgPts.length).toFixed(1));
        const cy = Number((svgPts.reduce((s, p) => s + p.y, 0) / svgPts.length).toFixed(1));

        // Estimar largo máximo de lateral desde bounding box real del polígono
        const xs = ent.vertices.map((v) => v.x);
        const ys = ent.vertices.map((v) => v.y);
        const approxLatM = Math.max(
          15,
          Math.round(Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * unitScaleMeters * 0.65)
        );
        const minVertZ = zValues.length ? Math.min(...zValues) : avgZ;
        const maxVertZ = zValues.length ? Math.max(...zValues) : avgZ;

        const idx = newBlocks.length + 1;
        newBlocks.push({
          id: `B-0${idx}`,
          name: `B-0${idx}`,
          areaHa,
          valveId: idx % 2 === 1 ? "V1" : "V2",
          inletElevM: Number(avgZ.toFixed(2)),
          lateralLenM: approxLatM,
          slopeDeltaM: Number((maxVertZ - minVertZ).toFixed(2)),
          submainDiamMm: 50,
          submainLenM: Math.max(12, Math.round(approxLatM * 0.45)),
          shiftNum: 1,
          points: svgPts.map((p) => `${p.x},${p.y}`).join(" "),
          labelPos: { x: Math.max(25, cx - 38), y: cy - 4 },
          subPos: { x: Math.max(25, cx - 44), y: cy + 14 }
        });
      } else if (role === "contours") {
        customContours.push({ path: dPath, elevM: Number(avgZ.toFixed(1)), labelPt: svgPts[0] });
      } else if (role === "mainline") {
        customMainlines.push({ path: dPath, lenM: Number(realLenM.toFixed(1)), pts: svgPts });
      } else if (role === "tertiaries") {
        customTertiaries.push({ path: dPath, lenM: Number(realLenM.toFixed(1)) });
      } else if (role !== "ignore") {
        customReferences.push({ path: dPath });
      }
    }
  }

  // Si el CAD no traía bloques cerrados asignados pero sí polilíneas, conservar al menos un bloque editable
  const finalBlocks =
    newBlocks.length > 0
      ? newBlocks.slice(0, 24)
      : [
          {
            id: "B-01",
            name: "B-01 (Predio CAD)",
            areaHa: Number((((spanX * unitScaleMeters) * (spanY * unitScaleMeters) * 0.6) / 10000).toFixed(2)) || 1.5,
            valveId: "V1",
            inletElevM: Number(((bounds.minZ + bounds.maxZ) / 2).toFixed(2)),
            lateralLenM: Math.max(20, Math.round(spanX * unitScaleMeters * 0.4)),
            slopeDeltaM: Number((bounds.maxZ - bounds.minZ).toFixed(2)),
            submainDiamMm: 50,
            submainLenM: 35,
            shiftNum: 1,
            points: "120,90 560,90 560,320 120,320",
            labelPos: { x: 290, y: 195 },
            subPos: { x: 280, y: 215 }
          }
        ];

  const totalAreaHa = Number(finalBlocks.reduce((s, b) => s + b.areaHa, 0).toFixed(2));
  const mainlineOverrideM =
    customMainlines.length > 0
      ? Math.max(15, Math.round(customMainlines.reduce((s, m) => s + m.lenM, 0)))
      : 0;

  // Posicionar válvulas y cabezal según puntos importados o centroides de los bloques
  const v1Pos = importedValves[0] || {
    x: Number(finalBlocks[0].labelPos.x) + 35,
    y: Number(finalBlocks[0].labelPos.y) + 25
  };
  const v2Pos = importedValves[1] || (finalBlocks[1]
    ? { x: Number(finalBlocks[1].labelPos.x) + 35, y: Number(finalBlocks[1].labelPos.y) + 25 }
    : { x: Math.min(620, v1Pos.x + 80), y: Math.min(360, v1Pos.y + 70) });

  const pumpPos = importedValves[2] || (customMainlines[0]?.pts?.[0]) || { x: 58, y: 376 };

  return {
    ...prevState,
    projectName: parsedCad.fileName.replace(/\.[^.]+$/, ""),
    totalAreaHa,
    refElevationM: Number(bounds.minZ.toFixed(1)),
    pxToMeters: Number(metersPerSvgPx.toFixed(4)),
    mainlineLengthOverrideM: mainlineOverrideM,
    pumpNode: { x: pumpPos.x, y: pumpPos.y, elevM: Number(bounds.minZ.toFixed(1)) },
    valves: {
      V1: { id: "V1", x: v1Pos.x, y: v1Pos.y },
      V2: { id: "V2", x: v2Pos.x, y: v2Pos.y }
    },
    blocks: finalBlocks,
    selectedBlockId: finalBlocks[0].id,
    gpsWaypoints: importedWaypoints.slice(0, 40),
    cadOverlay: {
      sourceFile: parsedCad.fileName,
      format: parsedCad.format,
      contours: customContours,
      mainlines: customMainlines,
      tertiaries: customTertiaries,
      references: customReferences,
      texts: cadTexts.slice(0, 50)
    }
  };
}

/* ==========================================================================
   GENERADOR DXF MULTICAPA (Ejemplo AutoCAD + Exportación Red Diseñada)
   ========================================================================== */

export function exportProjectToDxf(state, sim, agro = null) {
  const scale = state.pxToMeters || 0.541;
  const toWorldX = (px) => (px * scale).toFixed(3);
  const toWorldY = (py) => ((410 - py) * scale).toFixed(3);
  const addText = (layer, wx, wy, h, str) =>
    `0\nTEXT\n8\n${layer}\n10\n${Number(wx).toFixed(2)}\n20\n${Number(wy).toFixed(2)}\n30\n0\n40\n${h}\n1\n${String(str).replace(/[\r\n]+/g, " ")}\n`;
  const addBox = (layer, x1, y1, x2, y2) =>
    `0\nLWPOLYLINE\n8\n${layer}\n90\n4\n70\n1\n10\n${x1.toFixed(2)}\n20\n${y1.toFixed(2)}\n10\n${x2.toFixed(2)}\n20\n${y1.toFixed(2)}\n10\n${x2.toFixed(2)}\n20\n${y2.toFixed(2)}\n10\n${x1.toFixed(2)}\n20\n${y2.toFixed(2)}\n`;

  let out = "0\nSECTION\n2\nENTITIES\n";

  // 1. Polígonos de Bloques de Riego
  for (const b of sim.blocks) {
    const pts = b.points.split(/\s+/).map((pair) => pair.split(",").map(Number));
    out += `0\nLWPOLYLINE\n8\nBLOQUES_RIEGO\n90\n${pts.length}\n70\n1\n38\n${b.inletElevM || 958.4}\n`;
    for (const [px, py] of pts) {
      out += `10\n${toWorldX(px)}\n20\n${toWorldY(py)}\n`;
    }
    out += addText("TEXTOS_HIDRAULICOS", toWorldX(b.labelPos.x), toWorldY(b.labelPos.y), 3.0, `${b.name} (${b.areaHa} ha - EU ${b.euPct}% - Pmin ${b.pMinMca} mca - Q ${b.flowLs} L/s)`);
  }

  // 2. Tubería Matriz identificada con Diámetro, Longitud y PN (Exigencia Pauta Planos INDAP Pág. 11)
  const mPts = [state.pumpNode, state.valves.V2, state.valves.V1];
  out += `0\nLWPOLYLINE\n8\nTUBERIA_MATRIZ\n90\n${mPts.length}\n70\n0\n38\n${state.pumpNode.elevM}\n`;
  for (const p of mPts) {
    out += `10\n${toWorldX(p.x)}\n20\n${toWorldY(p.y)}\n`;
  }
  out += addText(
    "TUBERIA_MATRIZ",
    toWorldX((state.pumpNode.x + state.valves.V2.x) / 2),
    toWorldY((state.pumpNode.y + state.valves.V2.y) / 2),
    2.6,
    `MATRIZ ${sim.pipe.shortName} DN ${sim.pipe.nominalMm}mm PN${sim.pipe.pnBar} L=${sim.bom.mainlineMeters}m`
  );

  // 3. Nodos Válvulas y Centro de Control / Cabezal UTM WGS84
  for (const [id, v] of Object.entries(state.valves)) {
    out += `0\nCIRCLE\n8\nVALVULAS\n10\n${toWorldX(v.x)}\n20\n${toWorldY(v.y)}\n30\n0\n40\n2.0\n`;
    out += addText("VALVULAS", toWorldX(v.x + 6), toWorldY(v.y - 4), 2.5, `VALVULA ${id}`);
  }

  const indapMeta = state.indap || {};
  const utmText = `CABEZAL CONTROL UTM WGS84: E ${indapMeta.utmEastM || 291450} / N ${indapMeta.utmNorthM || 6358120} (Huso ${indapMeta.utmZone || "19S"})`;
  out += `0\nCIRCLE\n8\nCABEZAL_CONTROL\n10\n${toWorldX(state.pumpNode.x)}\n20\n${toWorldY(state.pumpNode.y)}\n30\n0\n40\n2.8\n`;
  out += addText("CABEZAL_CONTROL", toWorldX(state.pumpNode.x + 6), toWorldY(state.pumpNode.y), 2.4, utmText);

  // 4. Flecha Norte Oficial (Exigencia Pauta Planos INDAP Pág. 11)
  const nx = 650 * scale;
  const ny = 385 * scale;
  out += `0\nLWPOLYLINE\n8\nINDAP_NORTE_SIMBOLOGIA\n90\n3\n70\n0\n10\n${(nx - 3).toFixed(2)}\n20\n${(ny - 6).toFixed(2)}\n10\n${nx.toFixed(2)}\n20\n${(ny + 6).toFixed(2)}\n10\n${(nx + 3).toFixed(2)}\n20\n${(ny - 6).toFixed(2)}\n`;
  out += addText("INDAP_NORTE_SIMBOLOGIA", nx - 1.5, ny + 8, 4.0, "N");

  // 5. Cuadros Oficiales INDAP (Cuadro 1 Agronómico, Cuadro 2 Emisor y Cuadro 7 Hidráulico + Presupuesto CLP)
  if (agro) {
    const bx = 710 * scale;
    let cy = 395 * scale;
    out += addBox("INDAP_CUADROS_OFICIALES", bx - 4, 15 * scale, bx + 215, 405 * scale);
    out += addText("INDAP_CUADROS_OFICIALES", bx, cy, 3.4, `PROYECTO INDAP: ${state.projectName} | POSTULANTE: ${indapMeta.farmerName || "N/A"} (${indapMeta.comuna || "Chile"})`);
    cy -= 7;
    out += addText("INDAP_CUADROS_OFICIALES", bx, cy, 2.7, "CUADRO 1 INDAP - RESUMEN DISENO AGRONOMICO:");
    cy -= 5;
    for (const r of agro.cuadro1Rows) {
      out += addText(
        "INDAP_CUADROS_OFICIALES",
        bx,
        cy,
        2.3,
        `${r.sector} | ${r.bloque} | ${r.cultivo} | Kc=${r.kc} | ETc=${r.demandaEtcMmDia} mm/d | q=${r.qEmisorLh} L/h | Sup=${r.superficieHa} ha | Pp=${r.ppMmH} mm/h | TR=${r.tiempoRiegoH} h`
      );
      cy -= 4.5;
    }
    cy -= 3;
    const c2 = agro.cuadro2Emitter;
    out += addText("INDAP_CUADROS_OFICIALES", bx, cy, 2.7, "CUADRO 2 INDAP - DATOS DEL EMISOR:");
    cy -= 4.8;
    out += addText("INDAP_CUADROS_OFICIALES", bx, cy, 2.3, `Modelo: ${c2.modelo} | Boquilla: ${c2.boquillaMm} | P.Op: ${c2.presionOpBar} Bar (${c2.presionOpMca} mca) | q=${c2.descargaLh} L/h | K=${c2.coeficienteK} | x=${c2.exponenteX}`);
    cy -= 7;
    const c7 = agro.cuadro7ResumenHidraulico;
    out += addText("INDAP_CUADROS_OFICIALES", bx, cy, 2.7, "CUADRO 7 INDAP - RESUMEN DISENO HIDRAULICO:");
    cy -= 4.8;
    out += addText("INDAP_CUADROS_OFICIALES", bx, cy, 2.3, `Sup=${c7.superficieHa} ha | Pin=${c7.pInM} m | Hf=${c7.hfRedM} m | Hs=${c7.hsSingularesM} m | Hcab=${c7.hCabezalM} m | ADT=${c7.adtRequeridaM} m | Q=${c7.caudalM3h} m3/h (${c7.caudalLs} L/s)`);
    cy -= 7;
    out += addText(
      "INDAP_CUADROS_OFICIALES",
      bx,
      cy,
      2.6,
      `PRESUPUESTO TOTAL: $${agro.budgetClp.totalPostuladoClp.toLocaleString("es-CL")} CLP (${agro.budgetClp.totalPostuladoUf} UF) | BONIFICACION INDAP/CNR (${agro.budgetClp.requestedSubsidyPct}%): $${agro.budgetClp.bonificacionEstatalClp.toLocaleString("es-CL")} CLP`
    );
  }

  out += "0\nENDSEC\n0\nEOF\n";
  return out;
}

export function generateSampleAutocadDxf() {
  return `0
SECTION
2
ENTITIES
0
LWPOLYLINE
8
CURVAS_NIVEL
90
4
70
0
38
964.0
10
0.0
20
210.0
10
140.0
20
222.0
10
280.0
20
206.0
10
380.0
20
215.0
0
LWPOLYLINE
8
CURVAS_NIVEL
90
4
70
0
38
960.0
10
0.0
20
135.0
10
145.0
20
145.0
10
285.0
20
130.0
10
380.0
20
138.0
0
LWPOLYLINE
8
CURVAS_NIVEL
90
4
70
0
38
956.0
10
0.0
20
55.0
10
150.0
20
65.0
10
290.0
20
50.0
10
380.0
20
58.0
0
LWPOLYLINE
8
BLOQUES_RIEGO
90
4
70
1
38
962.5
10
25.0
20
125.0
10
175.0
20
128.0
10
172.0
20
215.0
10
22.0
20
210.0
0
LWPOLYLINE
8
BLOQUES_RIEGO
90
4
70
1
38
961.8
10
188.0
20
128.0
10
352.0
20
122.0
10
348.0
20
212.0
10
185.0
20
215.0
0
LWPOLYLINE
8
BLOQUES_RIEGO
90
4
70
1
38
958.2
10
30.0
20
35.0
10
180.0
20
38.0
10
178.0
20
115.0
10
26.0
20
112.0
0
LWPOLYLINE
8
BLOQUES_RIEGO
90
4
70
1
38
957.5
10
192.0
20
36.0
10
355.0
20
32.0
10
352.0
20
112.0
10
190.0
20
115.0
0
LWPOLYLINE
8
TUBERIA_MATRIZ
90
4
70
0
38
956.0
10
12.0
20
15.0
10
184.0
20
25.0
10
184.0
20
122.0
10
184.0
20
195.0
0
CIRCLE
8
VALVULAS
10
184.0
20
170.0
30
962.0
40
2.5
0
CIRCLE
8
VALVULAS
10
184.0
20
78.0
30
958.0
40
2.5
0
ENDSEC
0
EOF
`;
}
