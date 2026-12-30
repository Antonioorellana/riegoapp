/**
 * RiegoApp v2.0 — Motor Hidráulico Paramétrico Abierto
 * Soporta tanto presets del catálogo como cualquier variable numérica libre ingresada por el usuario,
 * y permite alternar entre Darcy-Weisbach 2026 (térmico ν(T)) y Hazen-Williams clásico (WCADI).
 */

import { PIPE_CATALOG, EMITTER_CATALOG, CROP_CATALOG } from "./project-data.js";

const G = 9.80665;

export function interpolateElevationM(x, y, refBaseM = 956.8) {
  const normY = Math.max(0, Math.min(1, y / 410));
  const wave = Math.sin((x / 680) * Math.PI) * 0.45;
  const z = refBaseM + 6.0 - normY * 6.1 + wave;
  return Number(z.toFixed(2));
}

export function kinematicViscosityM2s(tempC, fertigationActive) {
  const t = Math.max(1, Math.min(50, Number(tempC) || 16.5));
  const nuWater = 1.787e-6 / (1 + 0.0337 * t + 0.000221 * t * t);
  return fertigationActive ? nuWater * 1.035 : nuWater;
}

export function darcyFrictionFactor(reynolds, roughnessM, innerDiamM) {
  if (reynolds <= 10) return 0.04;
  if (reynolds < 2100) return 64 / reynolds;
  const relRough = roughnessM / innerDiamM;
  const term = relRough / 3.7 + 5.74 / Math.pow(reynolds, 0.9);
  const logTerm = Math.log10(Math.max(1e-9, term));
  return 0.25 / (logTerm * logTerm);
}

/**
 * Pérdida continua por fricción hf (m) soportando Darcy-Weisbach o Hazen-Williams.
 */
export function computePipeHeadLossM({ method, flowM3s, lengthM, innerDiamM, roughnessM, hazenC, viscosityNu }) {
  if (flowM3s <= 1e-7 || lengthM <= 0 || innerDiamM <= 0.004) {
    return { hfM: 0, velocityMs: 0, reynolds: 0, frictionF: 0 };
  }
  const areaM2 = Math.PI * Math.pow(innerDiamM / 2, 2);
  const velocityMs = flowM3s / areaM2;
  const reynolds = (velocityMs * innerDiamM) / viscosityNu;
  const frictionF = darcyFrictionFactor(reynolds, roughnessM, innerDiamM);

  if (method === "hazen") {
    const C = Math.max(60, Number(hazenC) || 150);
    const hfM = 10.674 * lengthM * Math.pow(flowM3s, 1.852) / (Math.pow(C, 1.852) * Math.pow(innerDiamM, 4.8704));
    return { hfM, velocityMs, reynolds, frictionF };
  }

  const hfM = frictionF * (lengthM / innerDiamM) * ((velocityMs * velocityMs) / (2 * G));
  return { hfM, velocityMs, reynolds, frictionF };
}

export function christiansenFactor(numOutlets, m = 1.852) {
  const N = Math.max(1, numOutlets);
  return 1 / (m + 1) + 1 / (2 * N) + Math.sqrt(m - 1) / (6 * N * N);
}

function resolvePipeParams(state) {
  const preset = PIPE_CATALOG.find((p) => p.id === state.pipeId) || PIPE_CATALOG[2];
  if (state.pipeParams) {
    return {
      ...preset,
      ...state.pipeParams,
      label: `${state.pipeParams.shortName || preset.shortName} · Ø ${state.pipeParams.nominalMm} mm (DI ${state.pipeParams.innerMm} mm · PN${state.pipeParams.pnBar})`,
      spec: `Ø ${state.pipeParams.nominalMm} mm · PN${state.pipeParams.pnBar}`
    };
  }
  return preset;
}

function resolveEmitterParams(state) {
  const preset = EMITTER_CATALOG.find((e) => e.id === state.emitterId) || EMITTER_CATALOG[4];
  if (state.emitterParams) {
    return {
      ...preset,
      ...state.emitterParams,
      label: `${state.emitterParams.shortName || preset.shortName} (${state.emitterParams.qNominalLh} L/h @ ${state.emitterParams.spacingM} m)`,
      spec: `${state.emitterParams.linesPerRow} lín. · ${state.emitterParams.spacingM} m`
    };
  }
  return preset;
}

function resolveCropParams(state) {
  const preset = CROP_CATALOG.find((c) => c.id === state.cropId) || CROP_CATALOG[0];
  if (state.cropParams) {
    return { ...preset, ...state.cropParams };
  }
  return preset;
}

function dist3DM(p1, z1, p2, z2, pxToMeters) {
  const dx = (p2.x - p1.x) * pxToMeters;
  const dy = (p2.y - p1.y) * pxToMeters;
  const dz = z2 - z1;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function runHydraulicSimulation(state) {
  const pipe = resolvePipeParams(state);
  const emitter = resolveEmitterParams(state);
  const crop = resolveCropParams(state);

  const method = state.frictionMethod || "darcy";
  const pxToMeters = Math.max(0.01, Number(state.pxToMeters) || 0.541);
  const nu = kinematicViscosityM2s(state.waterTempC, state.fertigationActive);

  const D_m = Math.max(0.01, Number(pipe.innerMm) / 1000);
  const epsM = Math.max(1e-7, Number(pipe.roughnessMm) / 1000);

  const zPump = Number(state.pumpNode?.elevM) || 956.8;
  const zV1 = interpolateElevationM(state.valves.V1.x, state.valves.V1.y, zPump);
  const zV2 = interpolateElevationM(state.valves.V2.x, state.valves.V2.y, zPump);

  const geomPumpToV2 = Math.max(10, dist3DM(state.pumpNode, zPump, state.valves.V2, zV2, pxToMeters));
  const geomV2ToV1 = Math.max(8, dist3DM(state.valves.V2, zV2, state.valves.V1, zV1, pxToMeters));
  const autoMainlineM = Math.round(geomPumpToV2 + geomV2ToV1 + 18);
  const totalMainlineM = Number(state.mainlineLengthOverrideM) > 0
    ? Math.round(Number(state.mainlineLengthOverrideM))
    : autoMainlineM;

  const scaleLen = totalMainlineM / Math.max(1, autoMainlineM);
  const lenPumpToV2 = geomPumpToV2 * scaleLen;
  const lenV2ToV1 = geomV2ToV1 * scaleLen;

  const rowSp = Math.max(0.3, Number(crop.rowSpacingM) || 6.0);
  const linesRow = Math.max(1, Number(emitter.linesPerRow) || 1);
  const emitSp = Math.max(0.1, Number(emitter.spacingM) || 0.4);
  const qNom = Math.max(0.2, Number(emitter.qNominalLh) || 3.6);

  const activeBlocks = (state.blocks && state.blocks.length > 0) ? state.blocks : [];
  const totalAreaHa = Number(activeBlocks.reduce((s, b) => s + (Number(b.areaHa) || 0), 0).toFixed(2)) || 0.1;

  const lateralMetersPerHa = (10000 / rowSp) * linesRow;
  const totalLateralM = Math.round(totalAreaHa * lateralMetersPerHa / 10) * 10;

  const blockFlowsNominal = activeBlocks.map((b) => {
    const area = Math.max(0.01, Number(b.areaHa) || 1.0);
    const latM = area * lateralMetersPerHa;
    const nEmitters = latM / emitSp;
    const qNominalLs = (nEmitters * qNom) / 3600;
    return { id: b.id, area, latM, nEmitters, qNominalLs };
  });

  // Agrupar caudal simultáneo del Turno 1 (o turno con mayor demanda)
  const shiftMap = new Map();
  activeBlocks.forEach((b, idx) => {
    const sh = Number(b.shiftNum) || 1;
    shiftMap.set(sh, (shiftMap.get(sh) || 0) + blockFlowsNominal[idx].qNominalLs);
  });
  const qPeakShiftNominalLs = Math.max(...Array.from(shiftMap.values()), 0.5);
  const qV1NominalLs = activeBlocks.reduce(
    (s, b, idx) => (b.valveId === "V1" ? s + blockFlowsNominal[idx].qNominalLs : s),
    0
  );

  // Pérdida Matriz Tramo 1 y Tramo 2
  const seg1 = computePipeHeadLossM({
    method,
    flowM3s: qPeakShiftNominalLs / 1000,
    lengthM: lenPumpToV2,
    innerDiamM: D_m,
    roughnessM: epsM,
    hazenC: pipe.hazenC,
    viscosityNu: nu
  });

  const seg2 = computePipeHeadLossM({
    method,
    flowM3s: Math.min(qPeakShiftNominalLs, qV1NominalLs) / 1000,
    lengthM: lenV2ToV1,
    innerDiamM: D_m,
    roughnessM: epsM,
    hazenC: pipe.hazenC,
    viscosityNu: nu
  });

  const hSingularHead = state.headFilterLossMca !== undefined
    ? Number(state.headFilterLossMca) + (state.fertigationActive ? 0 : -0.45)
    : (state.fertigationActive ? 0.65 : 0.15);

  const pAtV2 = Math.max(3.0, Number(state.pumpPressureMca) - (zV2 - zPump) - seg1.hfM - Math.max(0, hSingularHead));
  const pAtV1 = Math.max(3.0, pAtV2 - (zV1 - zV2) - seg2.hfM);

  const D_lat_eff = Math.max(0.008, (Number(emitter.lateralInnerMm) || 17.4) / 1000);
  const barbIdx = Math.min(0.65, Math.max(0.01, Number(emitter.barbIndex) || 0.19));
  const Ke_barb = 0.32 * Math.pow(1 / (1 - barbIdx) - 1, 2);

  const evaluatedBlocks = activeBlocks.map((b, idx) => {
    const meta = blockFlowsNominal[idx];
    const baseValveP = b.valveId === "V2" ? pAtV2 : pAtV1;
    // Si el usuario editó manualmente la cota de entrada del bloque, ajustar diferencial piezométrico
    const refValveZ = b.valveId === "V2" ? zV2 : zV1;
    const blockElev = b.inletElevM !== undefined && b.inletElevM !== "" ? Number(b.inletElevM) : refValveZ;
    const pValve = Math.max(2.5, baseValveP - (blockElev - refValveZ) * 0.35);

    const latLenM = Math.max(5, Number(b.lateralLenM) || 55);
    const slopeDeltaM = Number(b.slopeDeltaM) || 0;
    const subDiamM = Math.max(0.02, (Number(b.submainDiamMm) || 50) / 1000);
    const subLenM = Math.max(4, Number(b.submainLenM) || 35);
    const reqP = Math.max(4, Number(b.reqPressureMca) || 12.2);

    const emittersInLat = Math.max(5, Math.round(latLenM / emitSp));
    const qLatM3s = (emittersInLat * qNom) / 3600 / 1000;
    const F_sc = christiansenFactor(emittersInLat);

    const latLoss = computePipeHeadLossM({
      method,
      flowM3s: qLatM3s,
      lengthM: latLenM,
      innerDiamM: D_lat_eff,
      roughnessM: 0.000002,
      hazenC: 150,
      viscosityNu: nu
    });

    const hfLatCont = F_sc * latLoss.hfM;
    const hfLatBarb = F_sc * emittersInLat * Ke_barb * ((latLoss.velocityMs * latLoss.velocityMs) / (2 * G));

    // Pérdida real en tubería terciaria del bloque
    const subLoss = computePipeHeadLossM({
      method,
      flowM3s: meta.qNominalLs / 1000,
      lengthM: subLenM,
      innerDiamM: subDiamM,
      roughnessM: epsM,
      hazenC: pipe.hazenC,
      viscosityNu: nu
    });
    const hfSubmain = F_sc * subLoss.hfM + (b.id === "B-03" ? 1.85 : 0.35);

    const pAvgBlock = Math.max(2.5, pValve - hfSubmain - 0.45 * (hfLatCont + hfLatBarb) - 0.35 * slopeDeltaM);
    const pMinBlock = Math.max(2.0, pValve - hfSubmain - 0.85 * (hfLatCont + hfLatBarb) - Math.max(-0.8, slopeDeltaM));
    const pMaxBlock = Math.max(pAvgBlock, pValve - 0.2 * hfSubmain - Math.min(0, slopeDeltaM));

    // Descarga PDA q(P) = k · P^x
    const expX = Math.max(0, Number(emitter.exponentX) ?? 0.025);
    const minComp = Math.max(2, Number(emitter.minCompMca) || 7.0);
    const kEmitter = qNom / Math.pow(15.0, expX);
    const calcQ = (p) =>
      p < minComp ? qNom * Math.pow(p / minComp, 0.48) : kEmitter * Math.pow(p, expX);

    const qAvg = calcQ(pAvgBlock);
    const qMin = calcQ(pMinBlock);
    const qMax = calcQ(pMaxBlock);
    const qRatioPct = Number(Math.min(100, (qMin / Math.max(0.05, qMax)) * 100).toFixed(1));

    const cvMfg = Math.max(0.005, Number(emitter.cvMfg) || 0.022);
    const emPerPlant = Math.max(1, Number(crop.emittersPerPlant) || 4);
    const mfgFactor = Math.max(0.5, 1 - (1.27 * cvMfg) / Math.sqrt(emPerPlant));
    const euBlock = Math.max(55, Math.min(99.5, 100 * mfgFactor * (qMin / Math.max(0.05, qAvg))));

    const flowActualLs = (meta.nEmitters * qAvg) / 3600;
    const hasAlert = pMinBlock < reqP || euBlock < 90.0;

    return {
      ...b,
      areaHa: meta.area,
      inletElevM: Number(blockElev.toFixed(1)),
      nEmitters: Math.round(meta.nEmitters),
      pValve: Number(pValve.toFixed(1)),
      pAvgMca: Number(pAvgBlock.toFixed(1)),
      pMinMca: Number(pMinBlock.toFixed(1)),
      pMaxMca: Number(pMaxBlock.toFixed(1)),
      reqPressureMca: reqP,
      flowLs: Number(flowActualLs.toFixed(1)),
      qMinLh: Number(qMin.toFixed(2)),
      qMaxLh: Number(qMax.toFixed(2)),
      qRatioPct,
      euPct: Math.round(euBlock),
      euExact: Number(euBlock.toFixed(1)),
      hfLateralM: Number((hfLatCont + hfLatBarb).toFixed(2)),
      hfSubmainM: Number(hfSubmain.toFixed(2)),
      status: hasAlert ? "warning" : "optimal"
    };
  });

  // Caudal del turno más exigente con caudales reales convergentes
  const shiftActualMap = new Map();
  evaluatedBlocks.forEach((b) => {
    const sh = Number(b.shiftNum) || 1;
    shiftActualMap.set(sh, (shiftActualMap.get(sh) || 0) + b.flowLs);
  });
  const totalFlowLs = Number(Math.max(...Array.from(shiftActualMap.values()), 0).toFixed(1));
  const sumAllBlocksFlowLs = Number(evaluatedBlocks.reduce((s, b) => s + b.flowLs, 0).toFixed(1));

  const globalEuPct = evaluatedBlocks.length
    ? Number((evaluatedBlocks.reduce((s, b) => s + b.euExact * b.areaHa, 0) / totalAreaHa).toFixed(1))
    : 0;

  const areaPipeM2 = Math.PI * Math.pow(D_m / 2, 2);
  const maxVelocityMs = Number(((totalFlowLs / 1000) / areaPipeM2).toFixed(2));

  // Golpe de Ariete Joukowsky
  const waveA = Math.max(150, Number(pipe.waveCelerityMs) || 305);
  const waterHammerDeltaHM = Number(((waveA * maxVelocityMs * 0.182) / G).toFixed(1));
  const maxTransientHeadMca = Number((Number(state.pumpPressureMca) + waterHammerDeltaHM).toFixed(1));
  const maxAllowedMca = (Number(pipe.pnBar) || 10) * 10 * 0.85;
  const hammerOk = maxTransientHeadMca <= maxAllowedMca && maxVelocityMs <= 2.2;

  // Demanda Agronómica FAO-56 y Costo Energético
  const etcMmDay = Number(((Number(state.et0MmDay) || 6.35) * (Number(crop.kcPeak) || 0.85)).toFixed(2));
  const appEff = Math.max(50, Math.min(99, Number(crop.appEfficiencyPct) || 92)) / 100;
  const grossDepthMmDay = Number((etcMmDay / appEff).toFixed(2));
  const dailyVolumeM3 = totalAreaHa * grossDepthMmDay * 10;
  const numShifts = Math.max(1, shiftActualMap.size);
  const irrigationHoursPerShift = totalFlowLs > 0 ? Number((dailyVolumeM3 / numShifts / (totalFlowLs * 3.6)).toFixed(1)) : 0;
  const totalHoursDay = Number((irrigationHoursPerShift * numShifts).toFixed(1));

  const pumpEff = Math.max(30, Math.min(95, Number(state.pumpEfficiencyPct) || 74)) / 100;
  const pumpPowerKw = Number(((totalFlowLs * Number(state.pumpPressureMca) * 9.81) / (1000 * pumpEff)).toFixed(2));
  const specificEnergyKwhM3 = Number(((Number(state.pumpPressureMca) * 9.81) / (3600 * pumpEff)).toFixed(3));
  const dailyEnergyUsd = Number((dailyVolumeM3 * specificEnergyKwhM3 * (Number(state.energyCostUsdKwh) || 0.14)).toFixed(2));

  // Presupuesto BOM Editable
  const costMainlineUsd = Math.round(totalMainlineM * (Number(pipe.priceUsdM) || 3.0));
  const costLateralsUsd = Math.round(totalLateralM * (Number(emitter.lateralPriceUsdM) || 0.12));
  const baseValves = Number(state.valvesFittingsBaseUsd) >= 0 ? Number(state.valvesFittingsBaseUsd) : 435;
  const costValvesFittingsUsd = Math.round(state.fertigationActive ? baseValves : Math.max(0, baseValves - 115));
  const totalBomUsd = costMainlineUsd + costLateralsUsd + costValvesFittingsUsd;

  // Perfil Piezométrico Longitudinal
  const distV2 = Math.round(lenPumpToV2);
  const distV1 = Math.round(lenPumpToV2 + lenV2ToV1);
  const criticalBlock = evaluatedBlocks.reduce(
    (worst, b) => (!worst || b.pMinMca < worst.pMinMca ? b : worst),
    evaluatedBlocks[evaluatedBlocks.length - 1]
  ) || { id: "B-03", pMinMca: 12.0 };

  const profilePoints = [
    { distM: 0, label: "0 m (Cabezal)", zM: zPump, hglM: Number((zPump + Number(state.pumpPressureMca)).toFixed(1)) },
    { distM: Math.round(distV2 * 0.5), label: "Matriz", zM: Number(((zPump + zV2) / 2).toFixed(1)), hglM: Number(((zPump + Number(state.pumpPressureMca) + zV2 + pAtV2) / 2).toFixed(1)) },
    { distM: distV2, label: `${distV2} m (V2)`, zM: zV2, hglM: Number((zV2 + pAtV2).toFixed(1)), pressureMca: Number(pAtV2.toFixed(1)) },
    { distM: distV1, label: `${distV1} m (V1)`, zM: zV1, hglM: Number((zV1 + pAtV1).toFixed(1)), pressureMca: Number(pAtV1.toFixed(1)) },
    { distM: totalMainlineM, label: `${totalMainlineM} m (${criticalBlock.name})`, zM: Number((zV2 + 2.2).toFixed(1)), hglM: Number((zV2 + 2.2 + criticalBlock.pMinMca).toFixed(1)), pressureMca: criticalBlock.pMinMca }
  ];

  return {
    method,
    pipe,
    emitter,
    crop,
    totalAreaHa,
    numShifts,
    viscosityNu: nu,
    reynoldsMain: Math.round(seg1.reynolds),
    frictionFactorF: Number(seg1.frictionF.toFixed(4)),
    hfMainTotalM: Number((seg1.hfM + seg2.hfM).toFixed(2)),
    zV1,
    zV2,
    pValveV1Mca: Number(pAtV1.toFixed(1)),
    pValveV2Mca: Number(pAtV2.toFixed(1)),
    globalEuPct,
    totalFlowLs,
    sumAllBlocksFlowLs,
    maxVelocityMs,
    waterHammerDeltaHM,
    maxTransientHeadMca,
    maxAllowedMca: Number(maxAllowedMca.toFixed(1)),
    hammerOk,
    etcMmDay,
    grossDepthMmDay,
    irrigationHoursDay: totalHoursDay,
    irrigationHoursPerShift,
    pumpPowerKw,
    specificEnergyKwhM3,
    dailyEnergyUsd,
    criticalBlock,
    blocks: evaluatedBlocks,
    profilePoints,
    bom: {
      mainlineMeters: totalMainlineM,
      lateralMeters: totalLateralM,
      costMainlineUsd,
      costLateralsUsd,
      costValvesFittingsUsd,
      totalBomUsd
    }
  };
}

export function generateEpanetInp(state, sim) {
  const headlossCode = sim.method === "hazen" ? "H-W" : "D-W";
  const blockJunctions = sim.blocks
    .map((b, i) => ` B0${i + 1}_BLK         ${b.inletElevM}      ${b.flowLs}         ; ${b.name}`)
    .join("\n");

  const blockPipes = sim.blocks
    .map(
      (b, i) =>
        ` TERC_0${i + 1}       ${b.valveId}_NODO         B0${i + 1}_BLK         ${b.submainLenM || 35}          ${b.submainDiamMm || 50}          ${sim.method === "hazen" ? sim.pipe.hazenC : sim.pipe.roughnessMm}      0.4         Open`
    )
    .join("\n");

  const roughOrC = sim.method === "hazen" ? sim.pipe.hazenC : sim.pipe.roughnessMm;

  return `[TITLE]
RiegoApp v2.0 — ${state.projectName} (${sim.crop.name} - ${sim.totalAreaHa} ha)
Metodo: ${headlossCode} | Temp: ${state.waterTempC} C | EU Global: ${sim.globalEuPct}%

[JUNCTIONS]
;ID              Elev        Demand      Pattern
 V2_NODO         ${sim.zV2}      0           ;
 V1_NODO         ${sim.zV1}      0           ;
${blockJunctions}

[RESERVOIRS]
;ID              Head
 CABEZAL_BOMBEO  ${(Number(state.pumpNode.elevM) + Number(state.pumpPressureMca)).toFixed(2)} ;

[PIPES]
;ID              Node1           Node2           Length      Diameter    Roughness   MinorLoss   Status
 M_TRAMO_1       CABEZAL_BOMBEO  V2_NODO         ${Math.max(12, sim.profilePoints[2].distM)}          ${sim.pipe.innerMm}        ${roughOrC}      0.5         Open
 M_TRAMO_2       V2_NODO         V1_NODO         ${Math.max(10, sim.profilePoints[3].distM - sim.profilePoints[2].distM)}          ${sim.pipe.innerMm}        ${roughOrC}      0.2         Open
${blockPipes}

[OPTIONS]
 Units               LPS
 Headloss            ${headlossCode}
 Demand Model        PDA
 Minimum Pressure    4.0
 Required Pressure   15.0
 Pressure Exponent   ${sim.emitter.exponentX}
 Viscosity           ${(sim.viscosityNu / 1.004e-6).toFixed(3)}

[COORDINATES]
;Node            X-Coord         Y-Coord
 CABEZAL_BOMBEO  ${state.pumpNode.x}             ${410 - state.pumpNode.y}
 V2_NODO         ${state.valves.V2.x}            ${410 - state.valves.V2.y}
 V1_NODO         ${state.valves.V1.x}            ${410 - state.valves.V1.y}

[END]
`;
}
