/**
 * RiegoApp v3.0 — Motor Oficial de Diseño Agronómico, Memoria Hidráulica INDAP y Presupuesto en CLP / UF
 * Basado en:
 *  1) Pauta para Elaboración de Proyectos: Riego Localizado de Alta Frecuencia (RLAF) v1.0 — INDAP / MINAGRI
 *  2) Anexo Técnico: Pauta para Elaboración de Proyectos de Riego por Aspersión v1.0 — INDAP / MINAGRI
 *  3) Conceptos sobre Diseño y Manejo de Riego Presurizado — CNR & INIA Intihuasi (Tapia & Osorio)
 *  4) Ley N° 18.450 (modificada por Ley N° 21.597 y Ley N° 21.758) — Fomento a Obras de Riego y Drenaje
 */

export const clpFormatter = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0
});

export function formatClp(amount) {
  return clpFormatter.format(Math.round(Number(amount) || 0));
}

export function formatUf(amountClp, ufValueClp = 38500) {
  const uf = (Number(amountClp) || 0) / Math.max(1000, Number(ufValueClp) || 38500);
  return `${uf.toLocaleString("es-CL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} UF`;
}

/**
 * Tabla 1 INDAP / Reglamento Ley 18.450 — Eficiencia de aplicación según método de riego
 */
export const IRRIGATION_METHODS_INDAP = [
  { id: "goteo", label: "RLAF · Goteo Localizado (Ef. INDAP 90%)", category: "rlaf", defaultEffPct: 90 },
  { id: "cinta", label: "RLAF · Cinta de Riego (Ef. INDAP 90%)", category: "rlaf", defaultEffPct: 90 },
  { id: "microaspersion", label: "RLAF · Microaspersión (Ef. INDAP 85%)", category: "rlaf", defaultEffPct: 85 },
  { id: "microjet", label: "RLAF · Microjet (Ef. INDAP 85%)", category: "rlaf", defaultEffPct: 85 },
  { id: "aspersion", label: "Aspersión Fija / Semimóvil / Móvil (Ef. INDAP 75%)", category: "aspersion", defaultEffPct: 75 },
  { id: "californiano", label: "Conducción Californiano (Ef. INDAP 65%)", category: "gravedad", defaultEffPct: 65 }
];

/**
 * Tabla 2 Anexo Aspersión INDAP (CNR Talca) + Tabla 3 INIA Intihuasi (Diámetro mojado bulbo)
 */
export const SOIL_TEXTURES_INDAP = [
  { id: "arcilloso", label: "Arcilloso (Vib < 5 mm/h)", daGcm3: 1.30, ccPct: 35.0, pmpPct: 17.0, vibMmH: 4.5, wettedDiamM: 1.70 },
  { id: "franco-arcilloso", label: "Franco Arcilloso (Vib 5–10 mm/h)", daGcm3: 1.25, ccPct: 27.0, pmpPct: 13.0, vibMmH: 7.5, wettedDiamM: 1.45 },
  { id: "franco", label: "Franco / Textura Media (Vib 10–20 mm/h)", daGcm3: 1.25, ccPct: 19.5, pmpPct: 10.0, vibMmH: 15.0, wettedDiamM: 1.25 },
  { id: "franco-arenoso", label: "Franco Arenoso (Vib 20–30 mm/h)", daGcm3: 1.50, ccPct: 14.0, pmpPct: 6.0, vibMmH: 25.0, wettedDiamM: 0.95 },
  { id: "arenoso", label: "Arenoso / Textura Ligera (Vib > 30 mm/h)", daGcm3: 1.65, ccPct: 9.0, pmpPct: 4.0, vibMmH: 35.0, wettedDiamM: 0.75 }
];

/**
 * Tramos de Postulación y Bonificación Estatal — INDAP (PRI/PROM) y Ley N° 18.450 (Ley 21.597 / 21.758)
 */
export const INDAP_SUBSIDY_PROGRAMS = [
  { id: "indap-pri", label: "INDAP PRI / PROM · Pequeño Productor Ley 18.910 (90% – máx. 95%)", maxSubsidyPct: 95, defaultSubsidyPct: 90, maxUfCap: 1000 },
  { id: "ley18450-a", label: "Ley 18.450 Art. 1 a) · Pequeño Productor Agrícola INDAP (Máx. 95%)", maxSubsidyPct: 95, defaultSubsidyPct: 95, maxUfCap: 1000 },
  { id: "ley18450-g", label: "Ley 18.450 Art. 1 g) · Comunidad Indígena (Ley 19.253) / Agrícola (Máx. 95%)", maxSubsidyPct: 95, defaultSubsidyPct: 95, maxUfCap: 5000 },
  { id: "ley18450-b", label: "Ley 18.450 Art. 1 b) · Ventas ≤ 2.400 UF y ≤ 12 HRB (Máx. 90%)", maxSubsidyPct: 90, defaultSubsidyPct: 90, maxUfCap: 40000 },
  { id: "ley18450-c", label: "Ley 18.450 Art. 1 c) · Ventas ≤ 2.400 UF y > 12 HRB (Máx. 80%)", maxSubsidyPct: 80, defaultSubsidyPct: 80, maxUfCap: 40000 },
  { id: "ley18450-d", label: "Ley 18.450 Art. 1 d) · Mediano Productor 2.400–10.000 UF (Máx. 70%)", maxSubsidyPct: 70, defaultSubsidyPct: 70, maxUfCap: 40000 },
  { id: "ley18450-h1", label: "Ley 18.450 Art. 1 h.1) · Org. de Usuarios ≥ 50% Pequeños Prod. (Máx. 90%)", maxSubsidyPct: 90, defaultSubsidyPct: 90, maxUfCap: 100000 }
];

/**
 * Ecuación 9 Oficial INDAP — Pérdida de carga unitaria Hazen-Williams J (m/m)
 * Q en m³/h, D interior en mm, C adimensional (Tabla 3/5 INDAP).
 */
export function indapHazenWilliamsUnitJ(flowM3h, innerDiamMm, hazenC = 150) {
  const Q = Math.max(0, Number(flowM3h) || 0);
  const D = Math.max(4, Number(innerDiamMm) || 50);
  const C = Math.max(60, Number(hazenC) || 150);
  if (Q <= 1e-6) return 0;
  return (105190 * Math.pow(Q, 1.852) / Math.pow(D, 4.87)) * Math.pow(150 / C, 1.852);
}

/**
 * Ecuación 11 Oficial INDAP — Factor de salidas múltiples de Christiansen con β = 1.75
 */
export function indapChristiansenFactor(numOutlets, beta = 1.75) {
  const n = Math.max(1, Math.round(Number(numOutlets) || 1));
  return 1 / (1 + beta) + 1 / (2 * n) + Math.sqrt(Math.max(0, beta - 1)) / (6 * n * n);
}

/**
 * Tabla 5 Anexo Aspersión INDAP — Factor de espaciamiento máximo de aspersores según viento
 */
export function windMaxSpacingFactor(windKmh) {
  const v = Math.max(0, Number(windKmh) || 10);
  if (v <= 17) return { pctDiam: 60, factorRadius: 1.2, rangeLabel: "0–17 km/h (60% Ø = 1.2·r)" };
  if (v <= 31) return { pctDiam: 54, factorRadius: 1.08, rangeLabel: "18–31 km/h (54% Ø = 1.08·r)" };
  if (v <= 39) return { pctDiam: 50, factorRadius: 1.0, rangeLabel: "32–39 km/h (50% Ø = 1.0·r)" };
  return { pctDiam: 45, factorRadius: 0.9, rangeLabel: "≥40 km/h (45% Ø = 0.9·r)" };
}

/**
 * Tabla 6 INIA Intihuasi — Recomendación técnica de sistema de filtraje según origen de agua y método
 */
export function recommendFiltrationSystem(waterSourceType, methodId) {
  const isSprinkler = methodId === "aspersion" || methodId === "californiano";
  if (isSprinkler) {
    return "Canastillo de succión + Válvula de pie/retención + Manómetros en baño de glicerina (sin filtro fino salvo boquilla < 2 mm)";
  }
  if (waterSourceType === "pozo" || waterSourceType === "noria") {
    return "Hidrociclón separador de arenas + Filtro de Anillas o Malla 120–140 mesh + Manómetros antes/después (ΔP limpieza 1–3 m.c.a.)";
  }
  if (waterSourceType === "canal") {
    return "Decantador / Desarenador + Filtro de Grava (arena sílice aristas vivas) + Filtro de Malla/Anillas 120–140 mesh";
  }
  return "Filtro de Grava o Anillas + Filtro Secundario de Malla 120–140 mesh (Tabla 6 INIA / Pauta Cabezal INDAP)";
}

/**
 * Ejecuta el Diseño Agronómico Oficial INDAP, los Cuadros 1–7 de Memoria Técnica y el Presupuesto en CLP / UF.
 */
export function runAgronomicAndIndapDesign(state, sim) {
  const indap = state.indap || {};
  const soil = state.soilParams || {};
  const fin = state.financialClp || {};
  const crop = sim.crop;
  const emitter = sim.emitter;
  const pipe = sim.pipe;

  const methodObj = IRRIGATION_METHODS_INDAP.find((m) => m.id === state.irrigationMethod) || IRRIGATION_METHODS_INDAP[0];
  const isSprinkler = methodObj.category === "aspersion";

  // 1. Clima: ET0 directo (CNR / eSIIR) o Bandeja Evaporación Clase A (EB * Kp — INIA Doc 4)
  const et0Mode = indap.et0SourceMode || "cnr";
  const ebMmDay = Math.max(0.5, Number(indap.panEvapMmDay) || 7.5);
  const kpPan = Math.max(0.4, Math.min(1.0, Number(indap.panKp) || 0.75));
  const effectiveEt0MmDay = et0Mode === "bandeja"
    ? Number((ebMmDay * kpPan).toFixed(2))
    : Math.max(0.5, Number(state.et0MmDay) || 6.35);

  const kc = Math.max(0.15, Number(crop.kcPeak) || 0.85);
  // Ecuación 1 INDAP: ETc = ET0 * Kc
  const etcMmDay = Number((effectiveEt0MmDay * kc).toFixed(2));

  // 2. Parámetros Físico-Hídricos del Suelo (Ecuación 1 Aspersión / Capacidad de Estanque Hr)
  const ccPct = Math.max(4, Number(soil.ccPct) || 19.5);
  const pmpPct = Math.max(1, Math.min(ccPct - 1, Number(soil.pmpPct) || 10.0));
  const daGcm3 = Math.max(0.8, Math.min(2.1, Number(soil.daGcm3) || 1.25));
  const rootDepthCm = Math.max(15, Number(soil.rootDepthCm) || 70);
  const depletionCr = Math.max(0.1, Math.min(0.9, Number(soil.depletionCr) || 0.35));
  const vibMmH = Math.max(1, Number(soil.vibMmH) || 15.0);
  const wettedDiamM = Math.max(0.3, Number(soil.wettedDiamM) || 1.25);

  const netDepthTankCm = ((ccPct - pmpPct) * daGcm3 * rootDepthCm * depletionCr) / 100;
  const netDepthTankMm = Number((netDepthTankCm * 10).toFixed(2));

  // 3. Frecuencia de Riego (Ecuación 3 INDAP) y Lámina Bruta (Ecuación 2 RLAF / Ecuación 4 Aspersión)
  const maxTheoreticalFreqDays = Math.max(1, Math.floor(netDepthTankMm / Math.max(0.2, etcMmDay)));
  const manualFreq = Number(indap.irrigationFrequencyDays) || 0;
  const frequencyDays = manualFreq > 0
    ? Math.max(1, Math.round(manualFreq))
    : (isSprinkler ? maxTheoreticalFreqDays : 1);

  const adjustedNetDepthMm = Number((frequencyDays * etcMmDay).toFixed(2));
  const appEffPct = Math.max(40, Math.min(98, Number(crop.appEfficiencyPct) || methodObj.defaultEffPct));
  const appEffDec = appEffPct / 100;
  const grossDepthLbMm = Number((adjustedNetDepthMm / appEffDec).toFixed(2));
  const dailyGrossDepthMm = Number((etcMmDay / appEffDec).toFixed(2));

  // 4. Demanda por Planta y Bulbo Húmedo (INIA Intihuasi Doc 4)
  const dhM = Math.max(0.3, Number(crop.rowSpacingM) || 6.0);
  const dpM = Math.max(0.1, Number(crop.plantSpacingM) || 2.5);
  const plantingFrameM2 = Number((dhM * dpM).toFixed(2));
  const plantsPerHa = Math.round(10000 / plantingFrameM2);
  const canopyCoverPct = Math.max(15, Math.min(100, Number(crop.canopyCoverPct) || 90));

  const netDemandPlantLDay = Number(((etcMmDay * plantingFrameM2 * canopyCoverPct) / 100).toFixed(2));
  const grossDemandPlantLDay = Number((netDemandPlantLDay / appEffDec).toFixed(2));

  const wettedAreaPerEmitterM2 = Number(((Math.PI * wettedDiamM * wettedDiamM) / 4).toFixed(2));
  const deM = Math.max(0.1, Number(emitter.spacingM) || 0.4);
  const nLinesPerRow = Math.max(1, Number(emitter.linesPerRow) || 1);
  const actualEmittersPerPlant = Number(((dpM / deM) * nLinesPerRow).toFixed(1));
  const targetPsmPct = isSprinkler ? 100 : 35;
  const minRecommendedEmittersPlant = Math.max(1, Math.ceil((plantingFrameM2 * targetPsmPct) / (100 * wettedAreaPerEmitterM2)));
  const wettedSoilPct = isSprinkler
    ? 100
    : Number(Math.min(100, ((actualEmittersPerPlant * wettedAreaPerEmitterM2) / plantingFrameM2) * 100).toFixed(1));

  // 5. Precipitación / Pluviometría del Sistema (Ecuación 4 RLAF / Ecuación 5 Aspersión)
  const qEmitterLh = Math.max(0.2, Number(emitter.qNominalLh) || 3.6);
  const precipMmH = Number(((qEmitterLh * nLinesPerRow) / (dhM * deM)).toFixed(2));

  // Verificación Viento en Aspersión (Tabla 5 INDAP)
  const windKmh = Math.max(0, Number(indap.windSpeedKmh) || 12);
  const throwRadiusM = Math.max(0.5, Number(emitter.wettedRadiusM) || (isSprinkler ? 12.0 : wettedDiamM / 2));
  const windRule = windMaxSpacingFactor(windKmh);
  const maxSprinklerSpacingWindM = Number((windRule.factorRadius * throwRadiusM).toFixed(2));

  // 6. Tiempo de Riego por Postura (Ecuación 5 / 6) y Posturas Diarias (Ecuación 7)
  const irrigationTimePerShiftH = Number((grossDepthLbMm / Math.max(0.1, precipMmH)).toFixed(2));
  const availableHoursDay = Math.max(2, Math.min(24, Number(state.maxHoursDay) || 14));
  const shiftChangeTimeH = isSprinkler ? 0.5 : 0;
  const maxShiftsPerDay = Math.max(1, Math.floor(availableHoursDay / Math.max(0.2, irrigationTimePerShiftH + shiftChangeTimeH)));

  const activeShiftsCount = Math.max(1, sim.numShifts || 1);
  const totalOperatingHoursDay = Number((activeShiftsCount * (irrigationTimePerShiftH + shiftChangeTimeH)).toFixed(2));

  // 7. Cuadro 1 INDAP: Resumen Diseño Agronómico por Sector / Bloque
  const cuadro1Rows = sim.blocks.map((b) => ({
    sector: `Turno ${b.shiftNum || 1}`,
    bloque: b.name,
    cultivo: crop.name,
    kc,
    demandaEtcMmDia: etcMmDay,
    laminaBrutaMm: grossDepthLbMm,
    qEmisorLh: qEmitterLh,
    espEmisorM: deM,
    nLatHilera: nLinesPerRow,
    superficieHa: b.areaHa,
    ppMmH: precipMmH,
    tiempoRiegoH: irrigationTimePerShiftH
  }));

  // 8. Cuadro 2 INDAP: Datos del Emisor / Aspersor
  const opPressureMca = Math.max(5, Number(emitter.opPressureMca) || (isSprinkler ? 25.0 : 12.0));
  const opPressureBar = Number((opPressureMca / 10).toFixed(2));
  const expX = Number(emitter.exponentX) ?? 0.025;
  const coeffK = Number((qEmitterLh / Math.pow(opPressureMca, expX)).toFixed(3));
  const cuadro2Emitter = {
    modelo: emitter.shortName || emitter.label,
    boquillaMm: emitter.nozzleMm || (isSprinkler ? "4.0 mm" : "Laberinto PC"),
    presionOpBar: opPressureBar,
    presionOpMca: opPressureMca,
    radioMojadoM: Number(throwRadiusM.toFixed(2)),
    descargaLh: qEmitterLh,
    descargaM3h: Number((qEmitterLh / 1000).toFixed(4)),
    coeficienteK: coeffK,
    exponenteX: expX
  };

  // 9. Cuadros 3, 4 y 5 INDAP: Análisis Hidráulico de Lateral Crítico y Sectores (Ec. 9–12 con β=1.75)
  const critBlk = sim.criticalBlock || sim.blocks[0];
  const latInnerMm = Math.max(8, Number(emitter.lateralInnerMm) || 17.4);
  const latWallMm = Number(emitter.lateralWallMm) || 1.3;
  const latOuterMm = Number((latInnerMm + 2 * latWallMm).toFixed(1));
  const latHazenC = isSprinkler ? 130 : 120; // Tabla 3 INDAP: Polietileno = 120, Aluminio = 130

  const cuadro5Sectors = sim.blocks.map((b) => {
    const latLenM = Math.max(5, Number(b.lateralLenM) || 58);
    const nOutletsLat = Math.max(1, Math.round(latLenM / deM));
    const qLatM3h = (nOutletsLat * qEmitterLh) / 1000;
    const jLat = indapHazenWilliamsUnitJ(qLatM3h, latInnerMm, latHazenC);
    const fIndap = indapChristiansenFactor(nOutletsLat, 1.75);
    const hflM = jLat * latLenM * fIndap;
    const zSlope = Number(b.slopeDeltaM) || 0;
    const pInRequiredM = opPressureMca + hflM + zSlope;
    const qSectorM3h = Number((b.flowLs * 3.6).toFixed(2));
    const nSimulLaterals = Math.max(1, Math.round((b.areaHa * 10000) / (dhM * latLenM) * nLinesPerRow));
    const latAreaM2 = Math.PI * Math.pow(latInnerMm / 2000, 2);
    const vLatMs = (qLatM3h / 3600) / latAreaM2;

    return {
      sectorName: `${b.name} (T${b.shiftNum || 1})`,
      latLenM,
      nOutletsLat,
      nSimulLaterals,
      qLatM3h: Number(qLatM3h.toFixed(3)),
      qSectorM3h,
      vLatMs: Number(vLatMs.toFixed(2)),
      jUnit: Number(jLat.toFixed(5)),
      fFactor: Number(fIndap.toFixed(3)),
      hflM: Number(hflM.toFixed(2)),
      desnivelM: zSlope,
      pOpM: opPressureMca,
      pInReqM: Number(pInRequiredM.toFixed(2)),
      pAvailableValveM: b.pValve,
      qVariationPct: Number((100 - b.qRatioPct).toFixed(1))
    };
  });

  const critLatRow = cuadro5Sectors.find((r) => r.sectorName.startsWith(critBlk.name)) || cuadro5Sectors[0];

  const cuadro3Lateral = {
    cCoef: latHazenC,
    nLateralesSimultaneos: critLatRow.nSimulLaterals,
    nEmisoresEnLinea: critLatRow.nOutletsLat,
    diamExternoMm: latOuterMm,
    espesorMm: latWallMm,
    diamInternoMm: latInnerMm,
    qEmisorM3h: Number((qEmitterLh / 1000).toFixed(4)),
    presionNominalM: opPressureMca,
    distEmisoresM: deM,
    qLateralM3h: critLatRow.qLatM3h,
    velocidadLateralMs: critLatRow.vLatMs
  };

  // 10. Cuadro 6 y Cuadro 7 INDAP: Análisis Tubería Matriz y Resumen Diseño Hidráulico (ADT)
  const pipeOuterMm = Number(pipe.nominalMm) || 90;
  const pipeInnerMm = Number(pipe.innerMm) || 84.6;
  const pipeWallMm = Number(Math.max(1.8, Math.abs(pipeOuterMm - pipeInnerMm) / 2).toFixed(1));
  const qSystemM3h = Number((sim.totalFlowLs * 3.6).toFixed(2));
  const zMaxBlock = Math.max(...sim.blocks.map((b) => Number(b.inletElevM) || 0));
  const zPump = Number(state.pumpNode?.elevM) || 956.8;
  const desnivelMatrizM = Number((zMaxBlock - zPump).toFixed(2));

  const cuadro6Matriz = {
    diamExteriorMm: pipeOuterMm,
    tipoTuberia: `${pipe.shortName} (PN${pipe.pnBar})`,
    cCoef: pipe.hazenC || 150,
    espesorMm: pipeWallMm,
    caudalM3h: qSystemM3h,
    velocidadMs: sim.maxVelocityMs,
    longitudM: sim.bom.mainlineMeters,
    hfMatrizM: sim.hfMainTotalM,
    desnivelTramoM: desnivelMatrizM
  };

  const hsSingularesM = Number((Number(indap.singularLossMca) ?? (sim.hfMainTotalM * 0.12 + 0.5)).toFixed(2));
  const hCabM = Number((Number(state.headFilterLossMca) || 4.5).toFixed(2));
  const maxSubmainLossM = Math.max(...sim.blocks.map((b) => b.hfSubmainM || 0.5));
  const hfTotalRedM = Number((sim.hfMainTotalM + maxSubmainLossM).toFixed(2));
  const adtRequiredM = Number((critLatRow.pInReqM + hfTotalRedM + hsSingularesM + hCabM + Math.max(0, desnivelMatrizM)).toFixed(2));

  const cuadro7ResumenHidraulico = {
    superficieHa: sim.totalAreaHa,
    pInM: critLatRow.pInReqM,
    hfRedM: hfTotalRedM,
    hsSingularesM,
    hCabezalM: hCabM,
    desnivelGeometricoM: desnivelMatrizM,
    adtRequeridaM: adtRequiredM,
    presionBombaConfigM: Number(state.pumpPressureMca),
    caudalM3h: qSystemM3h,
    caudalLs: sim.totalFlowLs,
    potenciaReqKw: sim.pumpPowerKw,
    potenciaReqHp: Number((sim.pumpPowerKw * 1.341).toFixed(2))
  };

  // 11. Presupuesto Oficial Itemizado en Pesos Chilenos ($ CLP) + UF + Subsidio INDAP / Ley 18.450
  const ufValueClp = Math.max(20000, Number(fin.ufValueClp) || 38500);
  const kwhCostClp = Math.max(30, Number(fin.energyCostClpKwh) || 155);
  const pipePriceClpM = Math.max(100, Number(pipe.priceClpM) || Math.round((Number(pipe.priceUsdM) || 3) * 960));
  const latPriceClpM = Math.max(30, Number(emitter.lateralPriceClpM) || Math.round((Number(emitter.lateralPriceUsdM) || 0.12) * 960));

  const costMatrizClp = Math.round(sim.bom.mainlineMeters * pipePriceClpM);
  const costLateralesClp = Math.round(sim.bom.lateralMeters * latPriceClpM);
  const costBombeoClp = Math.round(Number(fin.pumpUnitClp) >= 0 ? Number(fin.pumpUnitClp) : (580000 + sim.pumpPowerKw * 145000));
  const costCabezalClp = Math.round(Number(fin.headControlClp) >= 0 ? Number(fin.headControlClp) : (state.fertigationActive ? 620000 : 390000));
  const costValvulasTercClp = Math.round(Number(fin.valvesSubmainClp) >= 0 ? Number(fin.valvesSubmainClp) : (260000 + sim.blocks.length * 115000));
  const trenchPriceClpM = Number(fin.trenchLaborClpM) >= 0 ? Number(fin.trenchLaborClpM) : 1850;
  const costObrasManoObraClp = Math.round(sim.bom.mainlineMeters * trenchPriceClpM + sim.totalAreaHa * 140000);
  const costConsultoriaClp = Math.round(Number(fin.consultingClp) >= 0 ? Number(fin.consultingClp) : 380000);

  const subtotalNetoClp =
    costBombeoClp +
    costCabezalClp +
    costMatrizClp +
    costValvulasTercClp +
    costLateralesClp +
    costObrasManoObraClp +
    costConsultoriaClp;

  const ivaClp = Math.round(subtotalNetoClp * 0.19);
  const includeIvaInPostulation = fin.includeIva !== false;
  const totalPostuladoClp = includeIvaInPostulation ? subtotalNetoClp + ivaClp : subtotalNetoClp;
  const totalConIvaClp = subtotalNetoClp + ivaClp;
  const totalPostuladoUf = Number((totalPostuladoClp / ufValueClp).toFixed(2));

  const prog = INDAP_SUBSIDY_PROGRAMS.find((p) => p.id === fin.programId) || INDAP_SUBSIDY_PROGRAMS[0];
  const requestedSubsidyPct = Math.max(0, Math.min(prog.maxSubsidyPct, Number(fin.subsidyPct) || prog.defaultSubsidyPct));
  const bonificacionEstatalClp = Math.round(totalPostuladoClp * (requestedSubsidyPct / 100));
  const aporteAgricultorClp = totalPostuladoClp - bonificacionEstatalClp;
  const costoPorHaClp = Math.round(totalPostuladoClp / Math.max(0.1, sim.totalAreaHa));

  const dailyVolumeM3 = sim.totalAreaHa * dailyGrossDepthMm * 10;
  const dailyEnergyClp = Math.round(dailyVolumeM3 * sim.specificEnergyKwhM3 * kwhCostClp);
  const seasonEnergyClp = Math.round(dailyEnergyClp * 135); // Temporada típica riego 135 días efectivos

  // 12. Calendario Mensual / Fenológico de Riego (Tabla 7 INIA Intihuasi — en horas y minutos/día)
  const monthlyFactors = [
    { mes: "Septiembre (Brotación)", factor: 0.45 },
    { mes: "Octubre (Floración)", factor: 0.68 },
    { mes: "Noviembre (Cuaja)", factor: 0.85 },
    { mes: "Diciembre (Crec. Fruto)", factor: 0.96 },
    { mes: "Enero (Máx. Demanda)", factor: 1.00 },
    { mes: "Febrero (Madurez)", factor: 0.90 },
    { mes: "Marzo (Cosecha / Post)", factor: 0.70 },
    { mes: "Abril (Receso Inicial)", factor: 0.42 }
  ];
  const irrigationCalendar = monthlyFactors.map((m) => {
    const hrs = Number(((dailyGrossDepthMm * m.factor) / Math.max(0.1, precipMmH)).toFixed(2));
    return {
      periodo: m.mes,
      etcMesMmDia: Number((etcMmDay * m.factor).toFixed(2)),
      horasDia: hrs,
      minutosDia: Math.round(hrs * 60)
    };
  });

  // 13. Validaciones Normativas Oficiales INDAP / CNR
  const qAvailableSourceLs = Math.max(0.1, Number(indap.waterAvailableLs) || 20.0);
  const maxQVarPct = Math.max(...cuadro5Sectors.map((s) => s.qVariationPct));
  const isManualControl = (indap.automationMode || "automatico") === "manual";

  const complianceChecks = [
    {
      code: "INFILTRACION",
      label: `Precipitación vs. Infiltración Suelo (${precipMmH} ≤ ${vibMmH} mm/h)`,
      ok: precipMmH <= vibMmH,
      detail: precipMmH <= vibMmH
        ? "Cumple: sin escorrentía superficial (Pauta INDAP Ec. 4)"
        : `Excede Vib del suelo (${vibMmH} mm/h): reduzca caudal de emisor o aumente distanciamiento`
    },
    {
      code: "CAUDAL_FUENTE",
      label: `Caudal Turno vs. Fuente Disponible (${sim.totalFlowLs} ≤ ${qAvailableSourceLs} L/s)`,
      ok: sim.totalFlowLs <= qAvailableSourceLs,
      detail: sim.totalFlowLs <= qAvailableSourceLs
        ? "Cumple disponibilidad hídrica acreditada (Sección 3.1 INDAP)"
        : `Déficit de fuente: divida el riego en más turnos en la Tabla de Bloques`
    },
    {
      code: "VELOCIDAD_MATRIZ",
      label: `Velocidad Tubería Matriz (0.5 ≤ ${sim.maxVelocityMs} ≤ 2.0 m/s)`,
      ok: sim.maxVelocityMs >= 0.5 && sim.maxVelocityMs <= 2.0,
      detail: sim.maxVelocityMs >= 0.5 && sim.maxVelocityMs <= 2.0
        ? "Cumple rango hidráulico INDAP para PVC/HDPE/Aluminio (Pág. 7)"
        : sim.maxVelocityMs > 2.0
          ? "Velocidad > 2.0 m/s: aumente diámetro nominal de matriz"
          : "Velocidad < 0.5 m/s: riesgo de sedimentación, reduzca diámetro o agrupe turnos"
    },
    {
      code: "TOLERANCIA_Q",
      label: `Variación Caudal en Línea (${maxQVarPct}% ≤ 10% máx. INDAP)`,
      ok: maxQVarPct <= 10.0,
      detail: maxQVarPct <= 10.0
        ? "Cumple tolerancia máxima 10% de descarga entre emisores (Pág. 6)"
        : "Supera 10% de variación: use gotero autocompensado (PC), aumente DI lateral o suba presión"
    },
    {
      code: "HORAS_RIEGO",
      label: `Jornada Diaria (${totalOperatingHoursDay} h ≤ ${isManualControl ? Math.min(15, availableHoursDay) : availableHoursDay} h disp.)`,
      ok: totalOperatingHoursDay <= (isManualControl ? Math.min(15, availableHoursDay) : availableHoursDay),
      detail: totalOperatingHoursDay <= (isManualControl ? Math.min(15, availableHoursDay) : availableHoursDay)
        ? "Cumple jornada máxima de operación (Nota 1 INDAP: máx. 15 h riego manual)"
        : "Excede horas diarias disponibles: agrupe bloques en turnos simultáneos o suba precipitación"
    },
    {
      code: "TOPE_UF_INDAP",
      label: `Tope Programa ${prog.id.toUpperCase()} (${totalPostuladoUf} ≤ ${prog.maxUfCap.toLocaleString("es-CL")} UF)`,
      ok: totalPostuladoUf <= prog.maxUfCap,
      detail: totalPostuladoUf <= prog.maxUfCap
        ? `Elegible para bonificación de hasta ${prog.maxSubsidyPct}% (Ley 18.450 / INDAP)`
        : `Supera tope de ${prog.maxUfCap} UF del programa seleccionado; cambie a concurso general CNR`
    }
  ];

  return {
    methodObj,
    isSprinkler,
    et0Mode,
    effectiveEt0MmDay,
    etcMmDay,
    netDepthTankCm: Number(netDepthTankCm.toFixed(2)),
    netDepthTankMm,
    maxTheoreticalFreqDays,
    frequencyDays,
    adjustedNetDepthMm,
    appEffPct,
    grossDepthLbMm,
    dailyGrossDepthMm,
    plantingFrameM2,
    plantsPerHa,
    canopyCoverPct,
    netDemandPlantLDay,
    grossDemandPlantLDay,
    wettedAreaPerEmitterM2,
    actualEmittersPerPlant,
    minRecommendedEmittersPlant,
    wettedSoilPct,
    precipMmH,
    vibMmH,
    windRule,
    maxSprinklerSpacingWindM,
    irrigationTimePerShiftH,
    availableHoursDay,
    maxShiftsPerDay,
    totalOperatingHoursDay,
    filtrationRecommendation: recommendFiltrationSystem(indap.waterSourceType || "pozo", methodObj.id),
    cuadro1Rows,
    cuadro2Emitter,
    cuadro3Lateral,
    critLatRow,
    cuadro5Sectors,
    cuadro6Matriz,
    cuadro7ResumenHidraulico,
    irrigationCalendar,
    complianceChecks,
    allChecksPass: complianceChecks.every((c) => c.ok),
    budgetClp: {
      ufValueClp,
      program: prog,
      requestedSubsidyPct,
      includeIvaInPostulation,
      items: [
        { code: "1", name: `Unidad de Impulsión (${cuadro7ResumenHidraulico.potenciaReqHp} HP / ${sim.pumpPowerKw} kW · ${indap.energyType || "Eléctrica"})`, qty: "1 gl", unitClp: costBombeoClp, subtotalClp: costBombeoClp },
        { code: "2", name: `Cabezal de Control, Filtraje y ${state.fertigationActive ? "Venturi Fertirriego" : "Manometría"}`, qty: "1 gl", unitClp: costCabezalClp, subtotalClp: costCabezalClp },
        { code: "3", name: `Tubería Matriz ${pipe.shortName} Ø${pipe.nominalMm} mm (PN${pipe.pnBar})`, qty: `${sim.bom.mainlineMeters} m`, unitClp: pipePriceClpM, subtotalClp: costMatrizClp },
        { code: "4", name: `Tuberías Terciarias, Válvulas Sectoriales (${sim.blocks.length} blq.) y Fittings PVC`, qty: "1 gl", unitClp: costValvulasTercClp, subtotalClp: costValvulasTercClp },
        { code: "5", name: `Líneas de Riego / Emisores (${emitter.shortName})`, qty: `${sim.bom.lateralMeters.toLocaleString("es-CL")} m`, unitClp: latPriceClpM, subtotalClp: costLateralesClp },
        { code: "6", name: "Excavación Zanjas, Cama de Arena, Montaje y Pruebas Hidráulicas", qty: `${sim.bom.mainlineMeters} m + ${sim.totalAreaHa} ha`, unitClp: trenchPriceClpM, subtotalClp: costObrasManoObraClp },
        { code: "7", name: "Consultoría Ingeniería, Levantamiento UTM y Formulación INDAP", qty: "1 est", unitClp: costConsultoriaClp, subtotalClp: costConsultoriaClp }
      ],
      subtotalNetoClp,
      ivaClp,
      totalConIvaClp,
      totalPostuladoClp,
      totalPostuladoUf,
      bonificacionEstatalClp,
      bonificacionEstatalUf: Number((bonificacionEstatalClp / ufValueClp).toFixed(2)),
      aporteAgricultorClp,
      aporteAgricultorUf: Number((aporteAgricultorClp / ufValueClp).toFixed(2)),
      costoPorHaClp,
      costoPorHaUf: Number((costoPorHaClp / ufValueClp).toFixed(2)),
      dailyEnergyClp,
      seasonEnergyClp
    }
  };
}
