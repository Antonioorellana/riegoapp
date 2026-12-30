/**
 * RiegoApp v2.0 — Catálogos Industriales Completos + Estado Abierto 100% Editable
 * Todas las variables pueden elegirse desde preset comercial O escribirse libremente.
 */

export const PIPE_CATALOG = [
  // PVC-O Biaxiado Clase 500
  { id: "pvco-63", label: "PVC-O Clase 500 · Ø 63 mm (PN12.5)", shortName: "PVC-O C500", spec: "Ø 63 mm · PN12.5", nominalMm: 63, innerMm: 59.0, pnBar: 12.5, roughnessMm: 0.0015, hazenC: 155, waveCelerityMs: 315, priceUsdM: 1.95 },
  { id: "pvco-75", label: "PVC-O Clase 500 · Ø 75 mm (PN12.5)", shortName: "PVC-O C500", spec: "Ø 75 mm · PN12.5", nominalMm: 75, innerMm: 70.2, pnBar: 12.5, roughnessMm: 0.0015, hazenC: 155, waveCelerityMs: 310, priceUsdM: 2.35 },
  { id: "pvco-90", label: "PVC-O Clase 500 · Ø 90/110 Telescópico (PN12.5)", shortName: "PVC-O Clase 500", spec: "Ø 90 mm · PN12.5", nominalMm: 90, innerMm: 112.8, pnBar: 12.5, roughnessMm: 0.0015, hazenC: 155, waveCelerityMs: 305, priceUsdM: 3.00 },
  { id: "pvco-90-std", label: "PVC-O Clase 500 · Ø 90 mm Simple (PN12.5)", shortName: "PVC-O C500", spec: "Ø 90 mm · DI 84.6", nominalMm: 90, innerMm: 84.6, pnBar: 12.5, roughnessMm: 0.0015, hazenC: 155, waveCelerityMs: 305, priceUsdM: 2.90 },
  { id: "pvco-110", label: "PVC-O Clase 500 · Ø 110/125 Alta Cap. (PN12.5)", shortName: "PVC-O Clase 500", spec: "Ø 110 mm · PN12.5", nominalMm: 110, innerMm: 126.4, pnBar: 12.5, roughnessMm: 0.0015, hazenC: 155, waveCelerityMs: 298, priceUsdM: 3.85 },
  { id: "pvco-160", label: "PVC-O Clase 500 · Ø 160 mm (PN16)", shortName: "PVC-O C500", spec: "Ø 160 mm · PN16", nominalMm: 160, innerMm: 150.2, pnBar: 16.0, roughnessMm: 0.0015, hazenC: 155, waveCelerityMs: 302, priceUsdM: 6.90 },
  { id: "pvco-200", label: "PVC-O Clase 500 · Ø 200 mm (PN16)", shortName: "PVC-O C500", spec: "Ø 200 mm · PN16", nominalMm: 200, innerMm: 188.0, pnBar: 16.0, roughnessMm: 0.0015, hazenC: 155, waveCelerityMs: 298, priceUsdM: 10.40 },

  // PVC Hidráulico Clásico (Series WCADI DPV4, DPV6, DPV10)
  { id: "pvc-c10-50", label: "PVC Hidráulico Clase 10 · Ø 50 mm (DPV10)", shortName: "PVC C-10", spec: "Ø 50 mm · PN10", nominalMm: 50, innerMm: 45.2, pnBar: 10.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 420, priceUsdM: 1.35 },
  { id: "pvc-c6-63", label: "PVC Hidráulico Clase 6 · Ø 63 mm (DPV6)", shortName: "PVC C-6", spec: "Ø 63 mm · PN6", nominalMm: 63, innerMm: 59.2, pnBar: 6.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 365, priceUsdM: 1.55 },
  { id: "pvc-c6-75", label: "PVC Hidráulico Clase 6 · Ø 75 mm (DPV6)", shortName: "PVC C-6", spec: "Ø 75 mm · PN6", nominalMm: 75, innerMm: 70.6, pnBar: 6.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 360, priceUsdM: 2.05 },
  { id: "pvc-c10-90", label: "PVC Hidráulico Clase 10 · Ø 90 mm (DPV10)", shortName: "PVC C-10", spec: "Ø 90 mm · PN10", nominalMm: 90, innerMm: 81.4, pnBar: 10.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 415, priceUsdM: 2.70 },
  { id: "pvc-c4-110", label: "PVC Hidráulico Clase 4 · Ø 110 mm (DPV4)", shortName: "PVC C-4", spec: "Ø 110 mm · PN4", nominalMm: 110, innerMm: 105.6, pnBar: 4.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 325, priceUsdM: 2.60 },
  { id: "pvc-c6-160", label: "PVC Hidráulico Clase 6 · Ø 160 mm (DPV6)", shortName: "PVC C-6", spec: "Ø 160 mm · PN6", nominalMm: 160, innerMm: 150.6, pnBar: 6.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 355, priceUsdM: 5.80 },

  // HDPE PE100 y Acero
  { id: "hdpe-75-pn10", label: "HDPE PE100 · Ø 75 mm (PN10)", shortName: "HDPE PE100", spec: "Ø 75 mm · PN10", nominalMm: 75, innerMm: 66.0, pnBar: 10.0, roughnessMm: 0.007, hazenC: 145, waveCelerityMs: 280, priceUsdM: 2.25 },
  { id: "hdpe-90", label: "HDPE PE100 · Ø 90 mm (PN10)", shortName: "HDPE PE100", spec: "Ø 90 mm · PN10", nominalMm: 90, innerMm: 79.2, pnBar: 10.0, roughnessMm: 0.007, hazenC: 145, waveCelerityMs: 275, priceUsdM: 2.85 },
  { id: "hdpe-110-pn12", label: "HDPE PE100 · Ø 110 mm (PN12.5)", shortName: "HDPE PE100", spec: "Ø 110 mm · PN12.5", nominalMm: 110, innerMm: 93.8, pnBar: 12.5, roughnessMm: 0.007, hazenC: 145, waveCelerityMs: 295, priceUsdM: 4.10 },
  { id: "steel-100", label: "Acero Schedule 40 · Ø 4\" (114.3 mm)", shortName: "Acero Sch40", spec: "Ø 4\" · PN25", nominalMm: 114, innerMm: 102.3, pnBar: 25.0, roughnessMm: 0.045, hazenC: 130, waveCelerityMs: 1050, priceUsdM: 14.50 }
];

export const EMITTER_CATALOG = [
  { id: "pc-10", label: "Gotero Integrado PC 1.0 L/h (Ultra Bajo Caudal)", shortName: "Gotero PC 1.0 L/h", spec: "PC · 0.30 m", qNominalLh: 1.0, exponentX: 0.02, cvMfg: 0.025, spacingM: 0.30, linesPerRow: 1, lateralInnerMm: 13.8, barbIndex: 0.17, minCompMca: 6.0, maxCompMca: 38.0, lateralPriceUsdM: 0.115 },
  { id: "pc-16", label: "Gotero Integrado PC 1.6 L/h (Autocompensado)", shortName: "Gotero PC 1.6 L/h", spec: "PC · 0.40 m", qNominalLh: 1.6, exponentX: 0.02, cvMfg: 0.022, spacingM: 0.40, linesPerRow: 2, lateralInnerMm: 13.8, barbIndex: 0.18, minCompMca: 6.0, maxCompMca: 38.0, lateralPriceUsdM: 0.118 },
  { id: "pc-20", label: "Gotero Integrado PC 2.0 L/h (Autocompensado CNL)", shortName: "Gotero PC 2.0 L/h", spec: "PC CNL · 0.50 m", qNominalLh: 2.0, exponentX: 0.02, cvMfg: 0.020, spacingM: 0.50, linesPerRow: 2, lateralInnerMm: 13.8, barbIndex: 0.18, minCompMca: 7.0, maxCompMca: 40.0, lateralPriceUsdM: 0.125 },
  { id: "pc-22", label: "Gotero Integrado PC 2.2 L/h (Bajo Caudal)", shortName: "Gotero PC 2.2 L/h", spec: "Doble línea · 0.50 m", qNominalLh: 2.2, exponentX: 0.02, cvMfg: 0.020, spacingM: 0.50, linesPerRow: 2, lateralInnerMm: 13.8, barbIndex: 0.18, minCompMca: 6.5, maxCompMca: 38.0, lateralPriceUsdM: 0.128 },
  { id: "pc-36", label: "Gotero Integrado PC 3.6 L/h (Plastro/Rivulis Hydro PC)", shortName: "Gotero PC 3.6 L/h", spec: "Alta densidad · 0.385 m", qNominalLh: 3.6, exponentX: 0.025, cvMfg: 0.022, spacingM: 0.385, linesPerRow: 1, lateralInnerMm: 17.4, barbIndex: 0.19, minCompMca: 7.0, maxCompMca: 38.0, lateralPriceUsdM: 0.120175 },
  { id: "pc-40", label: "Gotero Integrado PC 4.0 L/h (Frutales Pesados)", shortName: "Gotero PC 4.0 L/h", spec: "PC · 0.60 m", qNominalLh: 4.0, exponentX: 0.03, cvMfg: 0.025, spacingM: 0.60, linesPerRow: 2, lateralInnerMm: 17.4, barbIndex: 0.19, minCompMca: 7.0, maxCompMca: 38.0, lateralPriceUsdM: 0.130 },
  { id: "turb-20", label: "Gotero Turbulento 2.0 L/h (No Compensado)", shortName: "Turbulento 2.0 L/h", spec: "Normal · 0.40 m", qNominalLh: 2.0, exponentX: 0.49, cvMfg: 0.035, spacingM: 0.40, linesPerRow: 1, lateralInnerMm: 13.8, barbIndex: 0.15, minCompMca: 6.0, maxCompMca: 22.0, lateralPriceUsdM: 0.082 },
  { id: "turb-40", label: "Gotero Turbulento 4.0 L/h (No Compensado)", shortName: "Turbulento 4.0 L/h", spec: "Doble línea · 0.60 m", qNominalLh: 4.0, exponentX: 0.51, cvMfg: 0.038, spacingM: 0.60, linesPerRow: 2, lateralInnerMm: 13.8, barbIndex: 0.16, minCompMca: 8.0, maxCompMca: 25.0, lateralPriceUsdM: 0.088 },
  { id: "boton-80", label: "Gotero Botón Insertado PC 8.0 L/h", shortName: "Botón PC 8.0 L/h", spec: "1 por árbol · 2.5 m", qNominalLh: 8.0, exponentX: 0.04, cvMfg: 0.030, spacingM: 1.25, linesPerRow: 1, lateralInnerMm: 17.4, barbIndex: 0.22, minCompMca: 8.0, maxCompMca: 35.0, lateralPriceUsdM: 0.165 },
  { id: "micro-35", label: "Microaspersor Autocompensado 35 L/h", shortName: "Microaspersor 35 L/h", spec: "1 por árbol · 3.0 m", qNominalLh: 35.0, exponentX: 0.05, cvMfg: 0.035, spacingM: 3.00, linesPerRow: 1, lateralInnerMm: 21.2, barbIndex: 0.12, minCompMca: 14.0, maxCompMca: 35.0, lateralPriceUsdM: 0.26 },
  { id: "micro-70", label: "Microaspersor Frutal 70 L/h (Cítricos/Paltos)", shortName: "Microaspersor 70 L/h", spec: "1 por árbol · 5.0 m", qNominalLh: 70.0, exponentX: 0.06, cvMfg: 0.040, spacingM: 5.00, linesPerRow: 1, lateralInnerMm: 25.0, barbIndex: 0.12, minCompMca: 15.0, maxCompMca: 38.0, lateralPriceUsdM: 0.31 }
];

export const CROP_CATALOG = [
  { id: "paltos", name: "Paltos Hass", rowSpacingM: 6.0, plantSpacingM: 2.5, kcPeak: 0.85, emittersPerPlant: 8, appEfficiencyPct: 92 },
  { id: "parras", name: "Uva de Mesa / Parras", rowSpacingM: 3.0, plantSpacingM: 2.0, kcPeak: 0.78, emittersPerPlant: 6, appEfficiencyPct: 92 },
  { id: "cerezos", name: "Cerezos Exportación", rowSpacingM: 4.5, plantSpacingM: 2.0, kcPeak: 0.90, emittersPerPlant: 6, appEfficiencyPct: 92 },
  { id: "arandanos", name: "Arándanos Alta Densidad", rowSpacingM: 3.0, plantSpacingM: 0.9, kcPeak: 0.82, emittersPerPlant: 4, appEfficiencyPct: 93 },
  { id: "nogales", name: "Nogales Chandler", rowSpacingM: 7.0, plantSpacingM: 5.0, kcPeak: 1.05, emittersPerPlant: 12, appEfficiencyPct: 90 },
  { id: "citricos", name: "Cítricos / Limones", rowSpacingM: 5.5, plantSpacingM: 2.5, kcPeak: 0.80, emittersPerPlant: 6, appEfficiencyPct: 91 },
  { id: "olivos", name: "Olivos Superintensivos", rowSpacingM: 4.0, plantSpacingM: 1.5, kcPeak: 0.70, emittersPerPlant: 4, appEfficiencyPct: 93 },
  { id: "almendros", name: "Almendros", rowSpacingM: 6.0, plantSpacingM: 4.0, kcPeak: 0.95, emittersPerPlant: 10, appEfficiencyPct: 91 },
  { id: "maiz", name: "Maíz Grano (Goteo Subterráneo)", rowSpacingM: 1.5, plantSpacingM: 0.2, kcPeak: 1.15, emittersPerPlant: 2, appEfficiencyPct: 94 },
  { id: "hortalizas", name: "Tomate / Hortalizas", rowSpacingM: 1.6, plantSpacingM: 0.4, kcPeak: 1.10, emittersPerPlant: 2, appEfficiencyPct: 92 }
];

export const DEFAULT_PROJECT_STATE = {
  projectName: "Fundo San José · Cuartel Paltos 01",
  totalAreaHa: 3.42,
  refElevationM: 958.4,
  pxToMeters: 0.541,
  mainlineLengthOverrideM: 0, // 0 = calculado geométricamente desde el trazado; >0 = forzado manual
  et0MmDay: 6.35,
  rtkAccuracyCm: 1.8,
  offlineSimulated: false,
  activeStep: "step-3",
  viewPosture: "auto",
  selectedBlockId: "B-01",
  toolMode: "inspect", // inspect | move-valve | gps-capture | draw-block

  // Método físico seleccionable por el ingeniero
  frictionMethod: "darcy", // darcy | hazen

  // IDs de preset seleccionados ("custom" cuando el usuario edita variables libremente)
  cropId: "paltos",
  pipeId: "pvco-90",
  emitterId: "pc-36",

  // Variables Abiertas del Sistema y Cabezal (100% editables)
  waterTempC: 16.5,
  fertigationActive: true,
  pumpPressureMca: 23.5,
  headFilterLossMca: 0.65,
  pumpEfficiencyPct: 74,
  energyCostUsdKwh: 0.14,
  valvesFittingsBaseUsd: 435,
  maxHoursDay: 18,

  // Variables Abiertas de Tubería Matriz (inicializadas desde pvco-90, editables libremente)
  pipeParams: {
    shortName: "PVC-O Clase 500",
    nominalMm: 90,
    innerMm: 112.8,
    pnBar: 12.5,
    roughnessMm: 0.0015,
    hazenC: 155,
    waveCelerityMs: 305,
    priceUsdM: 3.00
  },

  // Variables Abiertas de Emisor y Lateral (editables libremente)
  emitterParams: {
    shortName: "Gotero PC 3.6 L/h",
    qNominalLh: 3.6,
    exponentX: 0.025,
    cvMfg: 0.022,
    spacingM: 0.385,
    linesPerRow: 1,
    lateralInnerMm: 17.4,
    barbIndex: 0.19,
    minCompMca: 7.0,
    maxCompMca: 38.0,
    lateralPriceUsdM: 0.120175
  },

  // Variables Abiertas de Cultivo y Clima (editables libremente)
  cropParams: {
    name: "Paltos Hass",
    rowSpacingM: 6.0,
    plantSpacingM: 2.5,
    kcPeak: 0.85,
    emittersPerPlant: 8,
    appEfficiencyPct: 92
  },

  // Capas GIS
  layers: {
    mainline: true,
    tertiaries: true,
    fertigation: true,
    contours: true,
    cadReference: true
  },

  // Nodos hidráulicos
  pumpNode: { x: 64, y: 384, elevM: 956.8 },
  valves: {
    V1: { id: "V1", x: 343, y: 138 },
    V2: { id: "V2", x: 348, y: 220 }
  },

  // Tabla editable de Bloques / Sub-Áreas de Riego
  blocks: [
    {
      id: "B-01",
      name: "B-01",
      areaHa: 1.14,
      valveId: "V1",
      inletElevM: 960.9,
      lateralLenM: 58,
      slopeDeltaM: -0.6,
      submainDiamMm: 58,
      submainLenM: 32,
      reqPressureMca: 12.2,
      shiftNum: 1,
      points: "85,68 332,48 342,210 96,225",
      labelPos: { x: 145, y: 136 },
      subPos: { x: 145, y: 156 }
    },
    {
      id: "B-02",
      name: "B-02",
      areaHa: 1.18,
      valveId: "V1",
      inletElevM: 960.8,
      lateralLenM: 64,
      slopeDeltaM: -0.2,
      submainDiamMm: 58,
      submainLenM: 35,
      reqPressureMca: 12.2,
      shiftNum: 1,
      points: "346,48 612,72 595,222 356,210",
      labelPos: { x: 422, y: 136 },
      subPos: { x: 422, y: 156 }
    },
    {
      id: "B-03",
      name: "B-03",
      areaHa: 1.10,
      valveId: "V2",
      inletElevM: 959.6,
      lateralLenM: 76,
      slopeDeltaM: 2.6,
      submainDiamMm: 50,
      submainLenM: 42,
      reqPressureMca: 12.2,
      shiftNum: 1,
      points: "104,234 588,230 562,368 124,376",
      labelPos: { x: 255, y: 300 },
      subPos: { x: 235, y: 320 }
    }
  ],

  // Capas CAD importadas desde DWG/DXF/KML/GeoJSON
  cadOverlay: null,

  // Puntos GNSS RTK
  gpsWaypoints: [
    { id: "RTK-01", x: 448, y: 292, elevM: 958.4, accCm: 1.8, note: "Estaca control RTK Sur" }
  ],

  // Cola Offline-First (Outbox)
  outboxQueue: [
    {
      id: "019412a0-7c4b-7001",
      action: "INIT_DEM_TIN_3D",
      detail: "Malla TIN inicializada + variables abiertas listas para edición",
      ts: "Sincronizado"
    }
  ]
};
