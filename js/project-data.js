/**
 * RiegoApp — Catálogo Técnico 2026 y Datos Espaciales Base del Predio
 * Separado del marcado siguiendo buenas prácticas de arquitectura limpia.
 */

export const PIPE_CATALOG = [
  {
    id: "pvco-90",
    label: "PVC-O Clase 500 · Ø 90/110 Telescópico (PN12.5)",
    shortName: "PVC-O Clase 500",
    spec: "Ø 90 mm · PN12.5",
    material: "PVC-O 500",
    nominalMm: 90,
    innerMm: 112.8, // Equivalente hidráulico matriz telescópica cabezal-terciaria (v = 1.48 m/s a 14.8 L/s)
    pnBar: 12.5,
    roughnessMm: 0.0015,
    waveCelerityMs: 305,
    priceUsdM: 3.0
  },
  {
    id: "pvco-110",
    label: "PVC-O Clase 500 · Ø 110/125 Alta Capacidad (PN12.5)",
    shortName: "PVC-O Clase 500",
    spec: "Ø 110 mm · PN12.5",
    material: "PVC-O 500",
    nominalMm: 110,
    innerMm: 126.4,
    pnBar: 12.5,
    roughnessMm: 0.0015,
    waveCelerityMs: 298,
    priceUsdM: 3.85
  },
  {
    id: "pvco-75",
    label: "PVC-O Clase 500 · Ø 75 mm (PN12.5)",
    shortName: "PVC-O Clase 500",
    spec: "Ø 75 mm · PN12.5",
    material: "PVC-O 500",
    nominalMm: 75,
    innerMm: 70.2,
    pnBar: 12.5,
    roughnessMm: 0.0015,
    waveCelerityMs: 310,
    priceUsdM: 2.35
  },
  {
    id: "hdpe-90",
    label: "HDPE PE100 · Ø 90 mm (PN10)",
    shortName: "HDPE PE100",
    spec: "Ø 90 mm · PN10",
    material: "HDPE PE100",
    nominalMm: 90,
    innerMm: 79.2,
    pnBar: 10.0,
    roughnessMm: 0.007,
    waveCelerityMs: 275,
    priceUsdM: 2.85
  },
  {
    id: "pvc-c10-90",
    label: "PVC Hidráulico C-10 · Ø 90 mm (PN10)",
    shortName: "PVC Clásico C-10",
    spec: "Ø 90 mm · PN10",
    material: "PVC-U C10",
    nominalMm: 90,
    innerMm: 81.4,
    pnBar: 10.0,
    roughnessMm: 0.0025,
    waveCelerityMs: 415,
    priceUsdM: 2.7
  }
];

export const EMITTER_CATALOG = [
  {
    id: "pc-36",
    label: "Gotero Integrado PC 3.6 L/h (Autocompensado)",
    shortName: "Gotero PC 3.6 L/h",
    spec: "Alta densidad · 0.385 m",
    qNominalLh: 3.6,
    exponentX: 0.025,
    cvMfg: 0.022,
    spacingM: 0.385,
    linesPerRow: 1, // 3.42 ha @ 6.0 m hilera = 5,700 m exactos de línea -> 14.8 L/s
    barbIndex: 0.19,
    minCompMca: 7.0,
    maxCompMca: 38.0,
    lateralPriceUsdM: 0.120175 // 5,700 m => $685 USD
  },
  {
    id: "pc-22",
    label: "Gotero Integrado PC 2.2 L/h (Bajo Caudal)",
    shortName: "Gotero PC 2.2 L/h",
    spec: "Doble línea · 0.50 m",
    qNominalLh: 2.2,
    exponentX: 0.02,
    cvMfg: 0.020,
    spacingM: 0.50,
    linesPerRow: 2,
    barbIndex: 0.18,
    minCompMca: 6.5,
    maxCompMca: 38.0,
    lateralPriceUsdM: 0.128
  },
  {
    id: "turb-40",
    label: "Gotero Turbulento 4.0 L/h (No Compensado)",
    shortName: "Turbulento 4.0 L/h",
    spec: "Doble línea · 0.60 m",
    qNominalLh: 4.0,
    exponentX: 0.51, // Sensible a variaciones topográficas de presión
    cvMfg: 0.038,
    spacingM: 0.60,
    linesPerRow: 2,
    barbIndex: 0.16,
    minCompMca: 8.0,
    maxCompMca: 25.0,
    lateralPriceUsdM: 0.088
  }
];

export const CROP_CATALOG = [
  { id: "paltos", name: "Paltos Hass", rowSpacingM: 6.0, plantSpacingM: 2.5, kcPeak: 0.85, emittersPerPlant: 8 },
  { id: "parras", name: "Uva de Mesa / Parras", rowSpacingM: 3.0, plantSpacingM: 2.0, kcPeak: 0.78, emittersPerPlant: 6 },
  { id: "cerezos", name: "Cerezos Exportación", rowSpacingM: 4.5, plantSpacingM: 2.0, kcPeak: 0.90, emittersPerPlant: 6 },
  { id: "arandanos", name: "Arándanos Alta Densidad", rowSpacingM: 3.0, plantSpacingM: 0.9, kcPeak: 0.82, emittersPerPlant: 4 }
];

export const DEFAULT_PROJECT_STATE = {
  projectName: "Fundo San José · Cuartel Paltos 01",
  totalAreaHa: 3.42,
  refElevationM: 958.4,
  et0MmDay: 6.35, // ETc = 6.35 * 0.85 = 5.40 mm/día
  rtkAccuracyCm: 1.8,
  offlineSimulated: false,
  activeStep: "step-3",
  viewPosture: "auto", // auto | mobile | guided | studio
  selectedBlockId: "B-01",
  toolMode: "inspect", // inspect | move-v1 | move-v2 | gps-capture

  // Parámetros configurables en vivo
  cropId: "paltos",
  pipeId: "pvco-90",
  emitterId: "pc-36",
  waterTempC: 16.5,
  fertigationActive: true,
  pumpPressureMca: 23.5, // Presión dinámica en cabezal de bombeo (V1 = 15.2 m.c.a.)

  // Visibilidad de capas GIS
  layers: {
    mainline: true,
    tertiaries: true,
    fertigation: true,
    contours: true
  },

  // Nodos hidráulicos en coordenadas SVG (viewBox 680 x 410, 1 px ≈ 0.72 m)
  pumpNode: { x: 64, y: 384, elevM: 956.8 },
  valves: {
    V1: { id: "V1", x: 343, y: 138 },
    V2: { id: "V2", x: 348, y: 220 }
  },

  // Bloques de riego del cuartel
  blocks: [
    {
      id: "B-01",
      name: "B-01",
      areaHa: 1.14,
      valveId: "V1",
      lateralLenM: 58,
      slopeDeltaM: -0.6,
      points: "85,68 332,48 342,210 96,225",
      labelPos: { x: 145, y: 136 },
      subPos: { x: 145, y: 156 }
    },
    {
      id: "B-02",
      name: "B-02",
      areaHa: 1.18,
      valveId: "V1",
      lateralLenM: 64,
      slopeDeltaM: -0.2,
      points: "346,48 612,72 595,222 356,210",
      labelPos: { x: 422, y: 136 },
      subPos: { x: 422, y: 156 }
    },
    {
      id: "B-03",
      name: "B-03",
      areaHa: 1.10,
      valveId: "V2",
      lateralLenM: 76,
      slopeDeltaM: 2.6, // Subida adversa que genera P mín ~11.4 m.c.a. (Alerta) hasta auto-optimizar
      points: "104,234 588,230 562,368 124,376",
      labelPos: { x: 255, y: 300 },
      subPos: { x: 235, y: 320 }
    }
  ],

  // Puntos GNSS RTK capturados en terreno
  gpsWaypoints: [
    { id: "RTK-01", x: 448, y: 292, elevM: 958.4, accCm: 1.8, note: "Estaca control RTK Sur" }
  ],

  // Cola de sincronización diferencial Offline-First (Outbox)
  outboxQueue: [
    {
      id: "019412a0-7c4b-7001",
      action: "INIT_DEM_TIN_3D",
      detail: "Malla TIN generada desde curvas 956–963 m + punto RTK ±1.8 cm",
      ts: "Sincronizado"
    }
  ]
};
