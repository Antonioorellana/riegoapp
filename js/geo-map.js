/**
 * RiegoApp v3.1 — Motor Geoespacial Real: Conversión Exacta WGS84 (Lat/Lon ↔ UTM 18S/19S),
 * Mapa Satelital Interactivo (Esri World Imagery / Google Satélite Híbrido / Topográfico),
 * GPS Real del Dispositivo (navigator.geolocation), Buscador de Predios en Chile y Cota DEM Real.
 */

// Elipsoide Oficial WGS84 (Exigido en Pauta INDAP Sección 2.1 y 3.2.1)
const WGS84_A = 6378137.0;
const WGS84_F = 1 / 298.257223563;
const WGS84_E2 = 2 * WGS84_F - WGS84_F * WGS84_F;
const WGS84_EP2 = WGS84_E2 / (1 - WGS84_E2);
const UTM_K0 = 0.9996;

/**
 * Catálogo Offline instantáneo de Valles y Comunas Agrícolas de Chile (Arica a Coyhaique)
 */
export const CHILE_AGRO_LOCATIONS = [
  { name: "Quillota · San Pedro (Valle del Aconcagua)", region: "Región de Valparaíso", comuna: "Quillota", lat: -32.9038, lon: -71.2312, elevM: 128 },
  { name: "San Felipe · Santa María (Aconcagua)", region: "Región de Valparaíso", comuna: "San Felipe", lat: -32.7508, lon: -70.7254, elevM: 654 },
  { name: "La Ligua · Valle de Petorca", region: "Región de Valparaíso", comuna: "La Ligua", lat: -32.4494, lon: -71.2317, elevM: 78 },
  { name: "Melipilla · Mallarauco / Bollenar", region: "Región Metropolitana", comuna: "Melipilla", lat: -33.6891, lon: -71.2153, elevM: 174 },
  { name: "Paine · Champa / Huelquén", region: "Región Metropolitana", comuna: "Paine", lat: -33.8080, lon: -70.7411, elevM: 382 },
  { name: "Ovalle · Valle del Limarí", region: "Región de Coquimbo", comuna: "Ovalle", lat: -30.6031, lon: -71.1995, elevM: 225 },
  { name: "Vallenar · Valle del Huasco (INIA)", region: "Región de Atacama", comuna: "Vallenar", lat: -28.5762, lon: -70.7594, elevM: 410 },
  { name: "Copiapó · Tierra Amarilla", region: "Región de Atacama", comuna: "Tierra Amarilla", lat: -27.4722, lon: -70.2647, elevM: 515 },
  { name: "Arica · Valle de Azapa", region: "Región de Arica y Parinacota", comuna: "Arica", lat: -18.5186, lon: -70.1783, elevM: 265 },
  { name: "Requínoa · Rengo (Valle del Cachapoal)", region: "Región de O'Higgins", comuna: "Requínoa", lat: -34.2831, lon: -70.8118, elevM: 418 },
  { name: "San Fernando · Santa Cruz (Colchagua)", region: "Región de O'Higgins", comuna: "Santa Cruz", lat: -34.6388, lon: -71.3658, elevM: 185 },
  { name: "Curicó · Molina / Romeral", region: "Región del Maule", comuna: "Curicó", lat: -34.9854, lon: -71.2394, elevM: 228 },
  { name: "Talca · San Clemente", region: "Región del Maule", comuna: "San Clemente", lat: -35.5378, lon: -71.4870, elevM: 205 },
  { name: "Linares · Longaví", region: "Región del Maule", comuna: "Longaví", lat: -35.9650, lon: -71.6836, elevM: 156 },
  { name: "Chillán · Coihueco (Ñuble)", region: "Región de Ñuble", comuna: "Coihueco", lat: -36.6275, lon: -71.8308, elevM: 242 },
  { name: "Los Ángeles · Mulchén (Biobío)", region: "Región del Biobío", comuna: "Los Ángeles", lat: -37.4697, lon: -72.3537, elevM: 145 },
  { name: "Angol · Renaico (Malleco)", region: "Región de La Araucanía", comuna: "Angol", lat: -37.7988, lon: -72.7086, elevM: 76 },
  { name: "Temuco · Freire / Vilcún", region: "Región de La Araucanía", comuna: "Freire", lat: -38.9525, lon: -72.6260, elevM: 112 },
  { name: "Osorno · Río Bueno (Praderas Sur)", region: "Región de Los Lagos", comuna: "Osorno", lat: -40.5740, lon: -73.1335, elevM: 65 },
  { name: "Frutillar · Puerto Varas", region: "Región de Los Lagos", comuna: "Frutillar", lat: -41.1258, lon: -73.0606, elevM: 142 }
];

/**
 * Convierte Latitud / Longitud (grados decimales WGS84) a Coordenadas UTM WGS84 (Este, Norte, Huso).
 */
export function latLonToUtm(latDeg, lonDeg, forcedZoneNumber = null) {
  const lat = Math.max(-80, Math.min(84, Number(latDeg) || -32.9038));
  const lon = Math.max(-180, Math.min(180, Number(lonDeg) || -71.2312));

  const zoneNumber = forcedZoneNumber
    ? Number(forcedZoneNumber)
    : Math.floor((lon + 180) / 6) + 1;
  const lonOrigin = (zoneNumber - 1) * 6 - 180 + 3;

  const latRad = (lat * Math.PI) / 180;
  const lonRad = (lon * Math.PI) / 180;
  const lonOriginRad = (lonOrigin * Math.PI) / 180;

  const sinLat = Math.sin(latRad);
  const cosLat = Math.cos(latRad);
  const tanLat = Math.tan(latRad);

  const N = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinLat * sinLat);
  const T = tanLat * tanLat;
  const C = WGS84_EP2 * cosLat * cosLat;
  const A = cosLat * (lonRad - lonOriginRad);

  const M =
    WGS84_A *
    ((1 - WGS84_E2 / 4 - (3 * WGS84_E2 * WGS84_E2) / 64 - (5 * Math.pow(WGS84_E2, 3)) / 256) * latRad -
      ((3 * WGS84_E2) / 8 + (3 * WGS84_E2 * WGS84_E2) / 32 + (45 * Math.pow(WGS84_E2, 3)) / 1024) * Math.sin(2 * latRad) +
      ((15 * WGS84_E2 * WGS84_E2) / 256 + (45 * Math.pow(WGS84_E2, 3)) / 1024) * Math.sin(4 * latRad) -
      ((35 * Math.pow(WGS84_E2, 3)) / 3072) * Math.sin(6 * latRad));

  const eastingM =
    UTM_K0 *
      N *
      (A +
        ((1 - T + C) * Math.pow(A, 3)) / 6 +
        ((5 - 18 * T + T * T + 72 * C - 58 * WGS84_EP2) * Math.pow(A, 5)) / 120) +
    500000.0;

  let northingM =
    UTM_K0 *
    (M +
      N *
        tanLat *
        ((A * A) / 2 +
          ((5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4)) / 24 +
          ((61 - 58 * T + T * T + 600 * C - 330 * WGS84_EP2) * Math.pow(A, 6)) / 720));

  const hemisphere = lat < 0 ? "S" : "N";
  if (lat < 0) {
    northingM += 10000000.0;
  }

  return {
    eastingM: Math.round(eastingM),
    northingM: Math.round(northingM),
    zoneNumber,
    hemisphere,
    zoneStr: `${zoneNumber}${hemisphere}`
  };
}

/**
 * Convierte Coordenadas UTM WGS84 (Este, Norte, Huso p.ej. "19S" o "18S") a Latitud / Longitud WGS84.
 */
export function utmToLatLon(eastingM, northingM, zoneStr = "19S") {
  const m = String(zoneStr || "19S").trim().toUpperCase().match(/^(\d{1,2})([NS])?$/);
  const zoneNumber = m ? Math.max(1, Math.min(60, Number(m[1]))) : 19;
  const isSouthern = m ? m[2] !== "N" : true;

  const x = (Number(eastingM) || 291450) - 500000.0;
  const y = isSouthern ? (Number(northingM) || 6358120) - 10000000.0 : (Number(northingM) || 0);

  const lonOrigin = (zoneNumber - 1) * 6 - 180 + 3;
  const e1 = (1 - Math.sqrt(1 - WGS84_E2)) / (1 + Math.sqrt(1 - WGS84_E2));

  const M = y / UTM_K0;
  const mu =
    M /
    (WGS84_A * (1 - WGS84_E2 / 4 - (3 * WGS84_E2 * WGS84_E2) / 64 - (5 * Math.pow(WGS84_E2, 3)) / 256));

  const phi1Rad =
    mu +
    ((3 * e1) / 2 - (27 * Math.pow(e1, 3)) / 32) * Math.sin(2 * mu) +
    ((21 * e1 * e1) / 16 - (55 * Math.pow(e1, 4)) / 32) * Math.sin(4 * mu) +
    ((151 * Math.pow(e1, 3)) / 96) * Math.sin(6 * mu) +
    ((1097 * Math.pow(e1, 4)) / 512) * Math.sin(8 * mu);

  const sinPhi1 = Math.sin(phi1Rad);
  const cosPhi1 = Math.cos(phi1Rad);
  const tanPhi1 = Math.tan(phi1Rad);

  const N1 = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinPhi1 * sinPhi1);
  const T1 = tanPhi1 * tanPhi1;
  const C1 = WGS84_EP2 * cosPhi1 * cosPhi1;
  const R1 = (WGS84_A * (1 - WGS84_E2)) / Math.pow(1 - WGS84_E2 * sinPhi1 * sinPhi1, 1.5);
  const D = x / (N1 * UTM_K0);

  const latRad =
    phi1Rad -
    ((N1 * tanPhi1) / R1) *
      ((D * D) / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * WGS84_EP2) * Math.pow(D, 4)) / 24 +
        ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * WGS84_EP2 - 3 * C1 * C1) * Math.pow(D, 6)) / 720);

  const lonRad =
    (D -
      ((1 + 2 * T1 + C1) * Math.pow(D, 3)) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * WGS84_EP2 + 24 * T1 * T1) * Math.pow(D, 5)) / 120) /
    cosPhi1;

  return {
    lat: Number(((latRad * 180) / Math.PI).toFixed(6)),
    lon: Number((lonOrigin + (lonRad * 180) / Math.PI).toFixed(6))
  };
}

/**
 * Transforma coordenadas internas del lienzo SVG (px, py con origen ref (340, 205))
 * a Latitud/Longitud reales respecto al punto ancla del predio (anchorLat, anchorLon).
 */
export function svgPointToLatLon(px, py, anchorLat, anchorLon, pxToMeters = 0.541) {
  const dxMeters = (px - 340) * pxToMeters;
  const dyMeters = (205 - py) * pxToMeters; // SVG Y crece hacia abajo, Norte crece hacia arriba
  const metersPerDegLat = 111132.92;
  const metersPerDegLon = 111412.84 * Math.cos((anchorLat * Math.PI) / 180);
  return {
    lat: anchorLat + dyMeters / metersPerDegLat,
    lon: anchorLon + dxMeters / Math.max(1000, metersPerDegLon)
  };
}

/**
 * Inversa: convierte un clic real (Lat, Lon) sobre el Mapa Satelital a coordenadas internas (px, py) del modelo.
 */
export function latLonToSvgPoint(lat, lon, anchorLat, anchorLon, pxToMeters = 0.541) {
  const metersPerDegLat = 111132.92;
  const metersPerDegLon = 111412.84 * Math.cos((anchorLat * Math.PI) / 180);
  const dyMeters = (lat - anchorLat) * metersPerDegLat;
  const dxMeters = (lon - anchorLon) * metersPerDegLon;
  return {
    x: Number((340 + dxMeters / pxToMeters).toFixed(1)),
    y: Number((205 - dyMeters / pxToMeters).toFixed(1))
  };
}

/**
 * Geocodificación inversa (Lat, Lon -> Comuna y Región de Chile) para GPS real y clic en mapa.
 */
export async function reverseGeocodeChile(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${Number(lat).toFixed(5)}&lon=${Number(lon).toFixed(5)}&zoom=12`;
    const res = await fetch(url, { headers: { "Accept-Language": "es" } });
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const comuna = addr.city || addr.town || addr.municipality || addr.village || addr.county || null;
      const region = addr.state || null;
      if (comuna || region) return { comuna, region };
    }
  } catch {}

  // Fallback offline al valle agrícola chileno más cercano
  let best = null;
  let bestDist = Infinity;
  for (const loc of CHILE_AGRO_LOCATIONS) {
    const d = Math.hypot(loc.lat - lat, loc.lon - lon);
    if (d < bestDist) {
      bestDist = d;
      best = loc;
    }
  }
  return best && bestDist < 1.2 ? { comuna: best.comuna, region: best.region } : null;
}

/**
 * Consulta elevación topográfica real (m.s.n.m.) desde Modelo Digital de Elevación Copernicus DEM (Open-Meteo API).
 */
export async function fetchRealElevationM(lat, lon) {
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${Number(lat).toFixed(5)}&longitude=${Number(lon).toFixed(5)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data?.elevation) && Number.isFinite(data.elevation[0])) {
      return Math.round(data.elevation[0] * 10) / 10;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Geocodificador híbrido:
 * 1) Acepta coordenadas directas ("-32.903, -71.231")
 * 2) Busca coincidencias instantáneas en el catálogo agrícola chileno
 * 3) Consulta Nominatim OpenStreetMap (priorizando Chile)
 */
export async function searchChileLocation(query) {
  const q = String(query || "").trim();
  if (!q) return [];

  // 1. Coordenadas directas Lat, Lon
  const coordMatch = q.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lon = Number(coordMatch[2]);
    if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return [{ displayName: `Coordenadas GPS (${lat.toFixed(5)}, ${lon.toFixed(5)})`, comuna: "Ubicación Directa", region: "Chile", lat, lon }];
    }
  }

  // 2. Coincidencias locales instantáneas
  const qNorm = q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const localMatches = CHILE_AGRO_LOCATIONS.filter((loc) => {
    const hay = `${loc.name} ${loc.comuna} ${loc.region}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return hay.includes(qNorm);
  }).map((loc) => ({
    displayName: `${loc.name} — ${loc.region}`,
    comuna: loc.comuna,
    region: loc.region,
    lat: loc.lat,
    lon: loc.lon,
    elevM: loc.elevM
  }));

  // 3. Geocodificación en vivo Nominatim OpenStreetMap
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&countrycodes=cl&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: { "Accept-Language": "es" } });
    if (res.ok) {
      const items = await res.json();
      const remoteMatches = items.map((it) => ({
        displayName: it.display_name,
        comuna: it.address?.city || it.address?.town || it.address?.village || it.address?.municipality || it.name || q,
        region: it.address?.state || "Chile",
        lat: Number(it.lat),
        lon: Number(it.lon)
      }));
      return [...localMatches, ...remoteMatches].slice(0, 6);
    }
  } catch {
    // Fallback offline silencioso a catálogo chileno integrado
  }
  return localMatches;
}

/**
 * Crea y administra el visor satelital Leaflet sincronizado con la capa vectorial SVG de RiegoApp.
 */
export function createSatelliteMapController({ containerId, initialLat, initialLon, initialZoom = 17, onMapMove }) {
  const container = document.getElementById(containerId);
  if (!container || typeof window === "undefined" || !window.L) {
    return null;
  }

  const L = window.L;
  const map = L.map(container, {
    center: [initialLat, initialLon],
    zoom: initialZoom,
    zoomControl: false,
    attributionControl: true
  });

  // Capas Base Reales:
  // 1) Esri World Imagery (Ortofoto Satelital HD sin bloqueo de API Key) + Etiquetas Híbridas
  const esriSat = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 19, attribution: "Satélite © Esri, Maxar, Earthstar Geographics" }
  );
  const esriLabels = L.tileLayer(
    "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 19, opacity: 0.85 }
  );
  const satHybridGroup = L.layerGroup([esriSat, esriLabels]);

  // 2) Google Maps Satélite Híbrido (Ortofoto + Caminos Rurales y Predios)
  const googleHybrid = L.tileLayer("https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", {
    maxZoom: 20,
    attribution: "Imágenes © Google Maps Satellite"
  });

  // 3) Mapa Topográfico / Caminos Rurales OpenStreetMap
  const osmTopo = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "© OpenStreetMap contributors"
  });

  let currentMode = "satelite";
  satHybridGroup.addTo(map);

  let userGpsMarker = null;
  let userGpsCircle = null;

  const setBaseMode = (mode) => {
    currentMode = mode;
    map.removeLayer(satHybridGroup);
    map.removeLayer(googleHybrid);
    map.removeLayer(osmTopo);

    if (mode === "cad") {
      container.hidden = true;
      return;
    }
    container.hidden = false;
    if (mode === "google") {
      googleHybrid.addTo(map);
    } else if (mode === "topo") {
      osmTopo.addTo(map);
    } else {
      satHybridGroup.addTo(map);
    }
    map.invalidateSize();
    if (onMapMove) onMapMove();
  };

  map.on("move zoom viewreset resize", () => {
    if (onMapMove) onMapMove();
  });

  // Observador de tamaño para re-ajustar teselas al cambiar entre Móvil / Tablet / PC
  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => {
      if (currentMode !== "cad") {
        map.invalidateSize({ animate: false });
        if (onMapMove) onMapMove();
      }
    });
    ro.observe(container);
  }

  return {
    map,
    getMode: () => currentMode,
    setBaseMode,
    flyToPredio(lat, lon, zoom = 17) {
      map.setView([lat, lon], zoom, { animate: true });
      if (onMapMove) onMapMove();
    },
    setUserGpsPin(lat, lon, accuracyM = 5) {
      if (userGpsMarker) map.removeLayer(userGpsMarker);
      if (userGpsCircle) map.removeLayer(userGpsCircle);
      userGpsCircle = L.circle([lat, lon], {
        radius: Math.max(3, accuracyM),
        color: "#0284C7",
        fillColor: "#38BDF8",
        fillOpacity: 0.2
      }).addTo(map);
      userGpsMarker = L.circleMarker([lat, lon], {
        radius: 7,
        color: "#FFFFFF",
        weight: 2.5,
        fillColor: "#0284C7",
        fillOpacity: 1
      })
        .bindTooltip(`Tu ubicación GPS (±${Math.round(accuracyM)} m)`, { direction: "top" })
        .addTo(map);
    },
    latLonToContainerPx(lat, lon) {
      return map.latLngToContainerPoint([lat, lon]);
    },
    containerPxToLatLon(x, y) {
      return map.containerPointToLatLng([x, y]);
    },
    getCenter() {
      const c = map.getCenter();
      return { lat: Number(c.lat.toFixed(6)), lon: Number(c.lng.toFixed(6)), zoom: map.getZoom() };
    }
  };
}
