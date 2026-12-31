/**
 * RiegoApp v3.0 — Catálogos Técnicos Chilenos en Pesos ($ CLP) + Parámetros INDAP / CNR Ley 18.450
 * Todas las variables pueden elegirse desde preset comercial O escribirse libremente en CLP y unidades SI.
 */

export const PIPE_CATALOG = [
  // PVC-O Biaxiado Clase 500
  { id: "pvco-63", label: "PVC-O Clase 500 · Ø 63 mm (PN12.5) — $2.690/m", shortName: "PVC-O C500", spec: "Ø 63 mm · PN12.5", nominalMm: 63, innerMm: 59.0, pnBar: 12.5, roughnessMm: 0.0015, hazenC: 150, waveCelerityMs: 315, priceClpM: 2690, priceUsdM: 1.95 },
  { id: "pvco-75", label: "PVC-O Clase 500 · Ø 75 mm (PN12.5) — $3.350/m", shortName: "PVC-O C500", spec: "Ø 75 mm · PN12.5", nominalMm: 75, innerMm: 70.2, pnBar: 12.5, roughnessMm: 0.0015, hazenC: 150, waveCelerityMs: 310, priceClpM: 3350, priceUsdM: 2.35 },
  { id: "pvco-90", label: "PVC-O Clase 500 · Ø 90/110 Telescópico (PN12.5) — $4.250/m", shortName: "PVC-O Clase 500", spec: "Ø 90 mm · PN12.5", nominalMm: 90, innerMm: 112.8, pnBar: 12.5, roughnessMm: 0.0015, hazenC: 150, waveCelerityMs: 305, priceClpM: 4250, priceUsdM: 3.00 },
  { id: "pvco-90-std", label: "PVC-O Clase 500 · Ø 90 mm Simple (PN12.5) — $3.980/m", shortName: "PVC-O C500", spec: "Ø 90 mm · DI 84.6", nominalMm: 90, innerMm: 84.6, pnBar: 12.5, roughnessMm: 0.0015, hazenC: 150, waveCelerityMs: 305, priceClpM: 3980, priceUsdM: 2.90 },
  { id: "pvco-110", label: "PVC-O Clase 500 · Ø 110/125 Alta Cap. (PN12.5) — $5.650/m", shortName: "PVC-O Clase 500", spec: "Ø 110 mm · PN12.5", nominalMm: 110, innerMm: 126.4, pnBar: 12.5, roughnessMm: 0.0015, hazenC: 150, waveCelerityMs: 298, priceClpM: 5650, priceUsdM: 3.85 },
  { id: "pvco-160", label: "PVC-O Clase 500 · Ø 160 mm (PN16) — $9.800/m", shortName: "PVC-O C500", spec: "Ø 160 mm · PN16", nominalMm: 160, innerMm: 150.2, pnBar: 16.0, roughnessMm: 0.0015, hazenC: 150, waveCelerityMs: 302, priceClpM: 9800, priceUsdM: 6.90 },
  { id: "pvco-200", label: "PVC-O Clase 500 · Ø 200 mm (PN16) — $14.900/m", shortName: "PVC-O C500", spec: "Ø 200 mm · PN16", nominalMm: 200, innerMm: 188.0, pnBar: 16.0, roughnessMm: 0.0015, hazenC: 150, waveCelerityMs: 298, priceClpM: 14900, priceUsdM: 10.40 },

  // PVC Hidráulico NCh 399 (Tabla 3 INDAP C = 150)
  { id: "pvc-c10-50", label: "PVC Hidráulico Clase 10 · Ø 50 mm (PN10) — $1.890/m", shortName: "PVC C-10", spec: "Ø 50 mm · PN10", nominalMm: 50, innerMm: 45.2, pnBar: 10.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 420, priceClpM: 1890, priceUsdM: 1.35 },
  { id: "pvc-c6-63", label: "PVC Hidráulico Clase 6 · Ø 63 mm (PN6) — $2.290/m", shortName: "PVC C-6", spec: "Ø 63 mm · PN6", nominalMm: 63, innerMm: 59.2, pnBar: 6.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 365, priceClpM: 2290, priceUsdM: 1.55 },
  { id: "pvc-c6-75", label: "PVC Hidráulico Clase 6 · Ø 75 mm (PN6) — $3.150/m", shortName: "PVC C-6", spec: "Ø 75 mm · PN6", nominalMm: 75, innerMm: 70.6, pnBar: 6.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 360, priceClpM: 3150, priceUsdM: 2.05 },
  { id: "pvc-c10-90", label: "PVC Hidráulico Clase 10 · Ø 90 mm (PN10) — $4.100/m", shortName: "PVC C-10", spec: "Ø 90 mm · PN10", nominalMm: 90, innerMm: 81.4, pnBar: 10.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 415, priceClpM: 4100, priceUsdM: 2.70 },
  { id: "pvc-c4-110", label: "PVC Hidráulico Clase 4 · Ø 110 mm (PN4) — $3.850/m", shortName: "PVC C-4", spec: "Ø 110 mm · PN4", nominalMm: 110, innerMm: 105.6, pnBar: 4.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 325, priceClpM: 3850, priceUsdM: 2.60 },
  { id: "pvc-c6-160", label: "PVC Hidráulico Clase 6 · Ø 160 mm (PN6) — $8.400/m", shortName: "PVC C-6", spec: "Ø 160 mm · PN6", nominalMm: 160, innerMm: 150.6, pnBar: 6.0, roughnessMm: 0.0025, hazenC: 150, waveCelerityMs: 355, priceClpM: 8400, priceUsdM: 5.80 },

  // HDPE PE100, Aluminio Acople Rápido, LayFlat y Acero (Tabla 3 / Tabla 5 INDAP)
  { id: "hdpe-75-pn10", label: "HDPE PE100 · Ø 75 mm (PN10, C=150) — $3.350/m", shortName: "HDPE PE100", spec: "Ø 75 mm · PN10", nominalMm: 75, innerMm: 66.0, pnBar: 10.0, roughnessMm: 0.007, hazenC: 150, waveCelerityMs: 280, priceClpM: 3350, priceUsdM: 2.25 },
  { id: "hdpe-90", label: "HDPE PE100 · Ø 90 mm (PN10, C=150) — $4.490/m", shortName: "HDPE PE100", spec: "Ø 90 mm · PN10", nominalMm: 90, innerMm: 79.2, pnBar: 10.0, roughnessMm: 0.007, hazenC: 150, waveCelerityMs: 275, priceClpM: 4490, priceUsdM: 2.85 },
  { id: "hdpe-110-pn12", label: "HDPE PE100 · Ø 110 mm (PN12.5, C=150) — $6.200/m", shortName: "HDPE PE100", spec: "Ø 110 mm · PN12.5", nominalMm: 110, innerMm: 93.8, pnBar: 12.5, roughnessMm: 0.007, hazenC: 150, waveCelerityMs: 295, priceClpM: 6200, priceUsdM: 4.10 },
  { id: "alum-50", label: "Aluminio Acople Rápido Aspersión · Ø 50 mm (2\", C=130) — $5.950/m", shortName: "Aluminio 2\"", spec: "Ø 50 mm · PN10", nominalMm: 50, innerMm: 47.6, pnBar: 10.0, roughnessMm: 0.015, hazenC: 130, waveCelerityMs: 920, priceClpM: 5950, priceUsdM: 6.20 },
  { id: "alum-75", label: "Aluminio Acople Rápido Aspersión · Ø 75 mm (3\", C=130) — $8.600/m", shortName: "Aluminio 3\"", spec: "Ø 75 mm · PN10", nominalMm: 75, innerMm: 72.4, pnBar: 10.0, roughnessMm: 0.015, hazenC: 130, waveCelerityMs: 910, priceClpM: 8600, priceUsdM: 8.95 },
  { id: "layflat-75", label: "Manga LayFlat PVC Reforzada · Ø 75 mm (3\", C=120) — $2.750/m", shortName: "LayFlat 3\"", spec: "Ø 75 mm · PN4", nominalMm: 75, innerMm: 74.0, pnBar: 4.0, roughnessMm: 0.025, hazenC: 120, waveCelerityMs: 210, priceClpM: 2750, priceUsdM: 2.85 },
  { id: "steel-100", label: "Acero Galvanizado Sch40 · Ø 4\" (114 mm, C=140) — $18.900/m", shortName: "Acero Sch40", spec: "Ø 4\" · PN25", nominalMm: 114, innerMm: 102.3, pnBar: 25.0, roughnessMm: 0.045, hazenC: 140, waveCelerityMs: 1050, priceClpM: 18900, priceUsdM: 14.50 }
];

export const EMITTER_CATALOG = [
  { id: "cinta-11", label: "Cinta de Riego 16 mm (8 mil) · 1.1 L/h @ 0.20 m — $135/m", shortName: "Cinta 1.1 L/h", spec: "Cinta · 0.20 m", qNominalLh: 1.1, exponentX: 0.50, cvMfg: 0.030, spacingM: 0.20, linesPerRow: 1, lateralInnerMm: 15.6, barbIndex: 0.08, minCompMca: 5.5, maxCompMca: 12.0, opPressureMca: 8.0, wettedRadiusM: 0.45, nozzleMm: "Laberinto Cinta", lateralPriceClpM: 135, lateralPriceUsdM: 0.095 },
  { id: "pc-10", label: "Gotero Integrado PC 1.0 L/h (Autocompensado) — $390/m", shortName: "Gotero PC 1.0 L/h", spec: "PC · 0.30 m", qNominalLh: 1.0, exponentX: 0.02, cvMfg: 0.025, spacingM: 0.30, linesPerRow: 1, lateralInnerMm: 13.8, barbIndex: 0.17, minCompMca: 6.0, maxCompMca: 38.0, opPressureMca: 10.0, wettedRadiusM: 0.55, nozzleMm: "Gotero PC", lateralPriceClpM: 390, lateralPriceUsdM: 0.115 },
  { id: "pc-16", label: "Gotero Integrado PC 1.6 L/h (Autocompensado) — $410/m", shortName: "Gotero PC 1.6 L/h", spec: "PC · 0.40 m", qNominalLh: 1.6, exponentX: 0.02, cvMfg: 0.022, spacingM: 0.40, linesPerRow: 2, lateralInnerMm: 13.8, barbIndex: 0.18, minCompMca: 6.0, maxCompMca: 38.0, opPressureMca: 10.0, wettedRadiusM: 0.60, nozzleMm: "Gotero PC", lateralPriceClpM: 410, lateralPriceUsdM: 0.118 },
  { id: "pc-20", label: "Gotero Integrado PC 2.0 L/h (Netafim/Rivulis PC) — $430/m", shortName: "Gotero PC 2.0 L/h", spec: "PC CNL · 0.50 m", qNominalLh: 2.0, exponentX: 0.02, cvMfg: 0.020, spacingM: 0.50, linesPerRow: 2, lateralInnerMm: 13.8, barbIndex: 0.18, minCompMca: 7.0, maxCompMca: 40.0, opPressureMca: 12.0, wettedRadiusM: 0.62, nozzleMm: "Gotero PC CNL", lateralPriceClpM: 430, lateralPriceUsdM: 0.125 },
  { id: "pc-22", label: "Gotero Integrado PC 2.2 L/h (Doble Línea) — $435/m", shortName: "Gotero PC 2.2 L/h", spec: "Doble línea · 0.50 m", qNominalLh: 2.2, exponentX: 0.02, cvMfg: 0.020, spacingM: 0.50, linesPerRow: 2, lateralInnerMm: 13.8, barbIndex: 0.18, minCompMca: 6.5, maxCompMca: 38.0, opPressureMca: 12.0, wettedRadiusM: 0.62, nozzleMm: "Gotero PC", lateralPriceClpM: 435, lateralPriceUsdM: 0.128 },
  { id: "pc-36", label: "Gotero Integrado PC 3.6 L/h (Hydro PC 20 mm) — $450/m", shortName: "Gotero PC 3.6 L/h", spec: "Alta densidad · 0.385 m", qNominalLh: 3.6, exponentX: 0.025, cvMfg: 0.022, spacingM: 0.385, linesPerRow: 1, lateralInnerMm: 17.4, barbIndex: 0.19, minCompMca: 7.0, maxCompMca: 38.0, opPressureMca: 12.0, wettedRadiusM: 0.65, nozzleMm: "Gotero PC 20mm", lateralPriceClpM: 450, lateralPriceUsdM: 0.120175 },
  { id: "pc-40", label: "Gotero Integrado PC 4.0 L/h (RAM / Frutales INIA) — $465/m", shortName: "Gotero PC 4.0 L/h", spec: "PC · 0.60 m", qNominalLh: 4.0, exponentX: 0.03, cvMfg: 0.025, spacingM: 0.60, linesPerRow: 2, lateralInnerMm: 17.4, barbIndex: 0.19, minCompMca: 7.0, maxCompMca: 38.0, opPressureMca: 12.0, wettedRadiusM: 0.68, nozzleMm: "Gotero PC RAM", lateralPriceClpM: 465, lateralPriceUsdM: 0.130 },
  { id: "turb-20", label: "Gotero Turbulento 2.0 L/h (No Compensado PE 16) — $310/m", shortName: "Turbulento 2.0 L/h", spec: "Normal · 0.40 m", qNominalLh: 2.0, exponentX: 0.49, cvMfg: 0.035, spacingM: 0.40, linesPerRow: 1, lateralInnerMm: 13.8, barbIndex: 0.15, minCompMca: 6.0, maxCompMca: 22.0, opPressureMca: 10.0, wettedRadiusM: 0.58, nozzleMm: "Laberinto Turb.", lateralPriceClpM: 310, lateralPriceUsdM: 0.082 },
  { id: "turb-40", label: "Gotero Turbulento 4.0 L/h (Vinilit / NaanTif PE 16) — $325/m", shortName: "Turbulento 4.0 L/h", spec: "Doble línea · 0.60 m", qNominalLh: 4.0, exponentX: 0.51, cvMfg: 0.038, spacingM: 0.60, linesPerRow: 2, lateralInnerMm: 13.8, barbIndex: 0.16, minCompMca: 8.0, maxCompMca: 25.0, opPressureMca: 10.0, wettedRadiusM: 0.62, nozzleMm: "Laberinto Turb.", lateralPriceClpM: 325, lateralPriceUsdM: 0.088 },
  { id: "boton-80", label: "Gotero Botón Insertado PC 8.0 L/h — $520/m", shortName: "Botón PC 8.0 L/h", spec: "Insertado · 1.25 m", qNominalLh: 8.0, exponentX: 0.04, cvMfg: 0.030, spacingM: 1.25, linesPerRow: 1, lateralInnerMm: 17.4, barbIndex: 0.22, minCompMca: 8.0, maxCompMca: 35.0, opPressureMca: 12.0, wettedRadiusM: 0.75, nozzleMm: "Botón PC", lateralPriceClpM: 520, lateralPriceUsdM: 0.165 },
  { id: "micro-35", label: "Microaspersor Puente / Estaca 35 L/h (Ef. 85%) — $690/m", shortName: "Microaspersor 35 L/h", spec: "1 por árbol · 3.0 m", qNominalLh: 35.0, exponentX: 0.05, cvMfg: 0.035, spacingM: 3.00, linesPerRow: 1, lateralInnerMm: 21.2, barbIndex: 0.12, minCompMca: 14.0, maxCompMca: 35.0, opPressureMca: 20.0, wettedRadiusM: 2.20, nozzleMm: "1.1 mm Violeta", lateralPriceClpM: 690, lateralPriceUsdM: 0.26 },
  { id: "micro-70", label: "Microaspersor Frutal 70 L/h (Paltos/Cítricos) — $780/m", shortName: "Microaspersor 70 L/h", spec: "1 por árbol · 5.0 m", qNominalLh: 70.0, exponentX: 0.06, cvMfg: 0.040, spacingM: 5.00, linesPerRow: 1, lateralInnerMm: 25.0, barbIndex: 0.12, minCompMca: 15.0, maxCompMca: 38.0, opPressureMca: 20.0, wettedRadiusM: 3.10, nozzleMm: "1.4 mm Azul", lateralPriceClpM: 780, lateralPriceUsdM: 0.31 },
  { id: "asp-1510", label: "Aspersor Impacto 3/4\" (Naan 5033 · 1.510 L/h @ 12x12 m) — $1.650/m", shortName: "Aspersor 3/4\" 1.51 m³/h", spec: "Cobertura · 12 m", qNominalLh: 1510.0, exponentX: 0.50, cvMfg: 0.040, spacingM: 12.0, linesPerRow: 1, lateralInnerMm: 47.6, barbIndex: 0.05, minCompMca: 20.0, maxCompMca: 45.0, opPressureMca: 25.0, wettedRadiusM: 13.0, nozzleMm: "4.4 x 2.5 mm", lateralPriceClpM: 1650, lateralPriceUsdM: 1.70 }
];

/**
 * Tabla 2 (RLAF) y Tabla 3 / Tabla 4 (Aspersión) Oficial INDAP — Coeficientes Kc, Cr y Profundidad Radicular
 */
export const CROP_CATALOG = [
  { id: "paltos", name: "Palto (Tabla 2 INDAP Kc 0.75–0.85)", rowSpacingM: 6.0, plantSpacingM: 2.5, kcMin: 0.75, kcMax: 0.85, kcPeak: 0.85, rootDepthCm: 70, depletionCr: 0.35, canopyCoverPct: 90, emittersPerPlant: 8, appEfficiencyPct: 90 },
  { id: "parras", name: "Vid de Mesa (Tabla 2 INDAP Kc 0.80–1.30)", rowSpacingM: 3.0, plantSpacingM: 2.0, kcMin: 0.80, kcMax: 1.30, kcPeak: 1.05, rootDepthCm: 90, depletionCr: 0.40, canopyCoverPct: 90, emittersPerPlant: 4, appEfficiencyPct: 90 },
  { id: "vinifera", name: "Vides Viníferas (Tabla 2 INDAP Kc 0.50–0.60)", rowSpacingM: 2.5, plantSpacingM: 1.2, kcMin: 0.50, kcMax: 0.60, kcPeak: 0.60, rootDepthCm: 90, depletionCr: 0.45, canopyCoverPct: 85, emittersPerPlant: 3, appEfficiencyPct: 90 },
  { id: "cerezos", name: "Cerezo (Tabla 2 INDAP Kc 1.00–1.25)", rowSpacingM: 4.5, plantSpacingM: 2.0, kcMin: 1.00, kcMax: 1.25, kcPeak: 1.15, rootDepthCm: 80, depletionCr: 0.35, canopyCoverPct: 90, emittersPerPlant: 6, appEfficiencyPct: 90 },
  { id: "arandanos", name: "Arándano (Tabla 2 INDAP Kc 0.60–1.00)", rowSpacingM: 3.0, plantSpacingM: 0.9, kcMin: 0.60, kcMax: 1.00, kcPeak: 0.95, rootDepthCm: 45, depletionCr: 0.30, canopyCoverPct: 85, emittersPerPlant: 4, appEfficiencyPct: 90 },
  { id: "avellano", name: "Avellano Europeo (Tabla 2 INDAP Kc 0.70–0.80)", rowSpacingM: 5.0, plantSpacingM: 3.0, kcMin: 0.70, kcMax: 0.80, kcPeak: 0.80, rootDepthCm: 70, depletionCr: 0.35, canopyCoverPct: 90, emittersPerPlant: 6, appEfficiencyPct: 90 },
  { id: "nogales", name: "Nogal (Tabla 2 INDAP Kc 0.90–1.10)", rowSpacingM: 7.0, plantSpacingM: 5.0, kcMin: 0.90, kcMax: 1.10, kcPeak: 1.10, rootDepthCm: 110, depletionCr: 0.40, canopyCoverPct: 95, emittersPerPlant: 12, appEfficiencyPct: 90 },
  { id: "citricos", name: "Limonero / Naranjo (Tabla 2 INDAP Kc 0.65–0.90)", rowSpacingM: 5.5, plantSpacingM: 2.5, kcMin: 0.60, kcMax: 0.90, kcPeak: 0.80, rootDepthCm: 75, depletionCr: 0.35, canopyCoverPct: 90, emittersPerPlant: 6, appEfficiencyPct: 90 },
  { id: "olivos", name: "Olivo (Tabla 2 INDAP Kc 0.55–0.85)", rowSpacingM: 4.0, plantSpacingM: 1.5, kcMin: 0.55, kcMax: 0.85, kcPeak: 0.75, rootDepthCm: 90, depletionCr: 0.45, canopyCoverPct: 85, emittersPerPlant: 4, appEfficiencyPct: 90 },
  { id: "manzano", name: "Manzano / Peral (Tabla 2 INDAP Kc 1.05–1.25)", rowSpacingM: 4.0, plantSpacingM: 1.5, kcMin: 1.00, kcMax: 1.25, kcPeak: 1.15, rootDepthCm: 85, depletionCr: 0.40, canopyCoverPct: 90, emittersPerPlant: 4, appEfficiencyPct: 90 },
  { id: "duraznero", name: "Duraznero / Nectarino / Ciruelo (Kc 1.00–1.15)", rowSpacingM: 4.5, plantSpacingM: 2.2, kcMin: 0.90, kcMax: 1.15, kcPeak: 1.10, rootDepthCm: 80, depletionCr: 0.40, canopyCoverPct: 90, emittersPerPlant: 6, appEfficiencyPct: 90 },
  { id: "kiwi", name: "Kiwi (Tabla 2 INDAP Kc 1.10–1.20)", rowSpacingM: 4.5, plantSpacingM: 3.0, kcMin: 1.10, kcMax: 1.20, kcPeak: 1.15, rootDepthCm: 65, depletionCr: 0.30, canopyCoverPct: 95, emittersPerPlant: 8, appEfficiencyPct: 90 },
  { id: "almendros", name: "Almendro (Tabla 2 INDAP Kc 0.95–1.05)", rowSpacingM: 6.0, plantSpacingM: 4.0, kcMin: 0.95, kcMax: 1.05, kcPeak: 1.00, rootDepthCm: 100, depletionCr: 0.45, canopyCoverPct: 90, emittersPerPlant: 10, appEfficiencyPct: 90 },
  { id: "frambuesa", name: "Frambuesa / Berries (Tabla 2 INDAP Kc 0.70–0.80)", rowSpacingM: 2.5, plantSpacingM: 0.5, kcMin: 0.70, kcMax: 0.80, kcPeak: 0.80, rootDepthCm: 50, depletionCr: 0.30, canopyCoverPct: 85, emittersPerPlant: 2, appEfficiencyPct: 90 },
  { id: "hortalizas", name: "Tomate / Hortalizas (Tabla 2 INDAP Kc 1.00–1.10)", rowSpacingM: 1.5, plantSpacingM: 0.4, kcMin: 1.00, kcMax: 1.10, kcPeak: 1.05, rootDepthCm: 50, depletionCr: 0.30, canopyCoverPct: 95, emittersPerPlant: 2, appEfficiencyPct: 90 },
  { id: "papas", name: "Papas (Tabla 3/4 INDAP Kc 1.00–1.10 · Cr 0.30)", rowSpacingM: 0.8, plantSpacingM: 0.3, kcMin: 1.00, kcMax: 1.10, kcPeak: 1.05, rootDepthCm: 60, depletionCr: 0.30, canopyCoverPct: 100, emittersPerPlant: 1, appEfficiencyPct: 90 },
  { id: "maiz", name: "Maíz (Tabla 3/4 INDAP Kc 1.00–1.10 · Cr 0.65)", rowSpacingM: 0.75, plantSpacingM: 0.2, kcMin: 1.00, kcMax: 1.10, kcPeak: 1.08, rootDepthCm: 120, depletionCr: 0.65, canopyCoverPct: 100, emittersPerPlant: 1, appEfficiencyPct: 90 },
  { id: "alfalfa", name: "Alfalfa (Tabla 3/4 Aspersión Kc 0.85–1.00 · Pr 180 cm)", rowSpacingM: 12.0, plantSpacingM: 12.0, kcMin: 0.85, kcMax: 1.00, kcPeak: 0.95, rootDepthCm: 180, depletionCr: 0.65, canopyCoverPct: 100, emittersPerPlant: 1, appEfficiencyPct: 75 },
  { id: "pradera", name: "Pradera / Empastada (Tabla 3/4 Aspersión Kc 0.90–1.05)", rowSpacingM: 12.0, plantSpacingM: 12.0, kcMin: 0.90, kcMax: 1.05, kcPeak: 1.00, rootDepthCm: 60, depletionCr: 0.65, canopyCoverPct: 100, emittersPerPlant: 1, appEfficiencyPct: 75 }
];

export const DEFAULT_PROJECT_STATE = {
  projectName: "Fundo San José · Cuartel Paltos 01",
  totalAreaHa: 3.42,
  refElevationM: 129.6,
  pxToMeters: 0.541,
  mainlineLengthOverrideM: 0,
  et0MmDay: 6.35,
  rtkAccuracyCm: 1.8,
  offlineSimulated: false,
  activeStep: "step-2",
  viewPosture: "auto",
  postureSchema: "v2.1",
  selectedBlockId: "B-01",
  toolMode: "inspect",

  // Método de Riego Oficial INDAP (Tabla 1) y Modelo Hidráulico
  irrigationMethod: "goteo",
  soilTextureId: "franco",
  frictionMethod: "darcy", // darcy | hazen

  // IDs de preset seleccionados
  cropId: "paltos",
  pipeId: "pvco-90",
  emitterId: "pc-36",

  // Georreferenciación Real Satelital y GPS (WGS84 Lat/Lon sincronizado con UTM 19S Quillota)
  geo: {
    lat: -32.9038,
    lon: -71.2312,
    zoom: 17,
    mapBaseMode: "satelite", // satelite | google | topo | cad
    gpsSource: "manual", // manual | gps-real
    gpsAccuracyM: null
  },

  // Antecedentes Oficiales Carpeta Técnica INDAP (Secciones 2 y 3 Pauta RLAF / Aspersión)
  indap: {
    farmerName: "Juan Pérez González",
    farmerRut: "12.345.678-9",
    region: "Región de Valparaíso",
    comuna: "Quillota",
    localidad: "San Pedro",
    projectObjective: "Instalación de sistema RLAF tecnificado con fertirriego",
    utmEastM: 291367,
    utmNorthM: 6357331,
    utmZone: "19S",
    waterSourceType: "pozo", // pozo | noria | canal | tranque
    waterAvailableLs: 18.5,
    wellDepthM: 32.0,
    staticLevelM: 8.5,
    dynamicLevelM: 14.2,
    energyType: "Eléctrica Trifásica", // Eléctrica Monofásica | Eléctrica Trifásica | Solar Fotovoltaica ERNC | Motobomba Combustión | Gravitacional
    meterDistanceM: 45,
    automationMode: "automatico", // automatico | manual
    et0SourceMode: "cnr", // cnr | bandeja
    panEvapMmDay: 7.8,
    panKp: 0.75,
    irrigationFrequencyDays: 1, // 0 = calcular por estanque suelo Hr/ETc
    windSpeedKmh: 12,
    singularLossMca: 1.2
  },

  // Parámetros Físico-Hídricos del Suelo (Tabla 2 Anexo Aspersión INDAP + INIA)
  soilParams: {
    daGcm3: 1.25,
    ccPct: 19.5,
    pmpPct: 10.0,
    rootDepthCm: 70,
    depletionCr: 0.35,
    vibMmH: 15.0,
    wettedDiamM: 1.25
  },

  // Presupuesto Oficial en Pesos Chilenos ($ CLP) y UF + Bonificación INDAP / Ley N° 18.450
  financialClp: {
    ufValueClp: 38500,
    programId: "indap-pri",
    subsidyPct: 90,
    includeIva: true,
    energyCostClpKwh: 155,
    pumpUnitClp: 850000,
    headControlClp: 620000,
    valvesSubmainClp: 580000,
    trenchLaborClpM: 1850,
    consultingClp: 380000
  },

  // Variables Abiertas del Sistema y Cabezal
  waterTempC: 16.5,
  fertigationActive: true,
  pumpPressureMca: 23.5,
  headFilterLossMca: 0.65,
  pumpEfficiencyPct: 74,
  energyCostUsdKwh: 0.14,
  valvesFittingsBaseUsd: 435,
  maxHoursDay: 14,

  // Variables Abiertas de Tubería Matriz
  pipeParams: {
    shortName: "PVC-O Clase 500",
    nominalMm: 90,
    innerMm: 112.8,
    pnBar: 12.5,
    roughnessMm: 0.0015,
    hazenC: 155,
    waveCelerityMs: 305,
    priceClpM: 4250,
    priceUsdM: 3.00
  },

  // Variables Abiertas de Emisor y Lateral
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
    opPressureMca: 12.0,
    wettedRadiusM: 0.65,
    nozzleMm: "Gotero PC 20mm",
    lateralPriceClpM: 450,
    lateralPriceUsdM: 0.120175
  },

  // Variables Abiertas de Cultivo y Clima
  cropParams: {
    name: "Palto Hass",
    rowSpacingM: 6.0,
    plantSpacingM: 2.5,
    kcPeak: 0.85,
    canopyCoverPct: 90,
    emittersPerPlant: 8,
    appEfficiencyPct: 90
  },

  // Capas GIS
  layers: {
    mainline: true,
    tertiaries: true,
    fertigation: true,
    contours: true,
    cadReference: true
  },

  // Nodos hidráulicos (Cotas reales Valle de Quillota / San Pedro m.s.n.m.)
  pumpNode: { x: 64, y: 384, elevM: 128.0 },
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
      inletElevM: 132.1,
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
      inletElevM: 132.0,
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
      inletElevM: 130.8,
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

  cadOverlay: null,

  gpsWaypoints: [
    { id: "GPS-01", x: 448, y: 292, elevM: 129.6, accCm: 350, note: "Punto control terreno Sur" }
  ],

  outboxQueue: [
    {
      id: "019412a0-7c4b-7001",
      action: "INIT_INDAP_RLAF_CLP",
      detail: "Pauta Agronómica INDAP + Presupuesto CLP/UF Ley 18.450 inicializados",
      ts: "Sincronizado"
    }
  ]
};
