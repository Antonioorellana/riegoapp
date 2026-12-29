/**
 * RiegoApp — Motor Físico e Hidráulico 2026 (EPANET 2.2 PDA + Darcy-Weisbach)
 * Implementa las ecuaciones actualizadas del Informe Ejecutivo:
 * 1. Viscosidad cinemática dinámica ν(T, fertirriego)
 * 2. Fricción Darcy-Weisbach + Swamee-Jain (Colebrook-White explícito)
 * 3. Pérdida local por protrusión de gotero integrado (Bagarello-Provenzano) + Scaloppi F
 * 4. Descarga dirigida por presión (PDA) q(P) = k · P^x y Uniformidad Keller-Karmeli (EU%)
 * 5. Transiente de Golpe de Ariete (Ecuación de Joukowsky ΔH = a · Δv / g)
 * 6. Evapotranspiración FAO-56 Penman-Monteith (ETc = ET0 · Kc) y Huella kWh/m³
 * 7. Exportador real a archivo .INP compatible con US EPA EPANET 2.2
 */

import { PIPE_CATALOG, EMITTER_CATALOG, CROP_CATALOG } from "./project-data.js";

const G = 9.80665;
const PX_TO_METERS = 0.541; // Escala métrica calibrada: trazado matriz = 240 m exactos

/**
 * Interpola la cota topográfica Z (m.s.n.m.) en cualquier punto (x, y) del plano SVG (680x410).
 * Parte superior del plano ~962.6 m, cabezal inferior ~956.8 m.
 */
export function interpolateElevationM(x, y) {
  const normY = Math.max(0, Math.min(1, y / 410));
  const wave = Math.sin((x / 680) * Math.PI) * 0.45;
  const z = 962.8 - normY * 6.1 + wave;
  return Number(z.toFixed(2));
}

/**
 * Viscosidad cinemática del agua ν(T) en m²/s corregida por temperatura y solución de fertirriego.
 */
export function kinematicViscosityM2s(tempC, fertigationActive) {
  const t = Math.max(2, Math.min(45, Number(tempC) || 16.5));
  // Fórmula empírica de Poiseuille-Hagen para agua limpia
  const nuWater = 1.787e-6 / (1 + 0.0337 * t + 0.000221 * t * t);
  // Solución nutritiva Venturi incrementa levemente viscosidad cinemática (~3.5%)
  return fertigationActive ? nuWater * 1.035 : nuWater;
}

/**
 * Factor de fricción f de Darcy-Weisbach (Laminar Hagen-Poiseuille / Turbulento Swamee-Jain).
 */
export function darcyFrictionFactor(reynolds, roughnessM, innerDiamM) {
  if (reynolds <= 10) return 0.04;
  if (reynolds < 2100) {
    return 64 / reynolds;
  }
  const relRough = roughnessM / innerDiamM;
  const term = relRough / 3.7 + 5.74 / Math.pow(reynolds, 0.9);
  const logTerm = Math.log10(Math.max(1e-9, term));
  return 0.25 / (logTerm * logTerm);
}

/**
 * Factor F de salidas múltiples de Christiansen ajustado por Scaloppi.
 */
export function christiansenFactor(numOutlets, m = 1.852) {
  const N = Math.max(1, numOutlets);
  return 1 / (m + 1) + 1 / (2 * N) + Math.sqrt(m - 1) / (6 * N * N);
}

/**
 * Distancia real 3D entre dos nodos considerando pendiente topográfica.
 */
function dist3DM(p1, z1, p2, z2) {
  const dx = (p2.x - p1.x) * PX_TO_METERS;
  const dy = (p2.y - p1.y) * PX_TO_METERS;
  const dz = z2 - z1;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Ejecuta la simulación hidráulica convergente completa del proyecto.
 */
export function runHydraulicSimulation(state) {
  const pipe = PIPE_CATALOG.find((p) => p.id === state.pipeId) || PIPE_CATALOG[0];
  const emitter = EMITTER_CATALOG.find((e) => e.id === state.emitterId) || EMITTER_CATALOG[0];
  const crop = CROP_CATALOG.find((c) => c.id === state.cropId) || CROP_CATALOG[0];

  const nu = kinematicViscosityM2s(state.waterTempC, state.fertigationActive);
  const D_m = pipe.innerMm / 1000;
  const areaPipeM2 = Math.PI * Math.pow(D_m / 2, 2);
  const epsM = pipe.roughnessMm / 1000;

  // Cotas interpoladas dinámicamente según posición actual en el mapa
  const zPump = state.pumpNode.elevM;
  const zV1 = interpolateElevationM(state.valves.V1.x, state.valves.V1.y);
  const zV2 = interpolateElevationM(state.valves.V2.x, state.valves.V2.y);

  // Tramos de Matriz Principal: Cabezal -> V2 -> V1
  const lenPumpToV2 = Math.max(18, dist3DM(state.pumpNode, zPump, state.valves.V2, zV2));
  const lenV2ToV1 = Math.max(12, dist3DM(state.valves.V2, zV2, state.valves.V1, zV1));
  const totalMainlineM = Math.round(lenPumpToV2 + lenV2ToV1 + 18); // +18m conexión a cabecera norte

  // Longitud total de laterales PE 16mm en el predio (según marco de plantación)
  const lateralMetersPerHa = (10000 / crop.rowSpacingM) * emitter.linesPerRow;
  const totalLateralM = Math.round(
    state.blocks.reduce((acc, b) => acc + b.areaHa * lateralMetersPerHa, 0) / 10
  ) * 10;

  // Caudal base nominal por bloque (L/s)
  const blockFlowsNominalLs = state.blocks.map((b) => {
    const latM = b.areaHa * lateralMetersPerHa;
    const nEmitters = latM / emitter.spacingM;
    const qLs = (nEmitters * emitter.qNominalLh) / 3600;
    return { id: b.id, latM, nEmitters, qNominalLs: qLs };
  });

  const qTotalNominalLs = blockFlowsNominalLs.reduce((s, b) => s + b.qNominalLs, 0);
  const qB12Ls = blockFlowsNominalLs[0].qNominalLs + blockFlowsNominalLs[1].qNominalLs;

  // Tramo 1 Matriz (Cabezal -> V2): transporta caudal total del sector
  const Q1_m3s = qTotalNominalLs / 1000;
  const v1_ms = Q1_m3s / areaPipeM2;
  const Re1 = (v1_ms * D_m) / nu;
  const f1 = darcyFrictionFactor(Re1, epsM, D_m);
  const hf1_m = f1 * (lenPumpToV2 / D_m) * ((v1_ms * v1_ms) / (2 * G));
  const hVenturiM = state.fertigationActive ? 0.65 : 0.15; // Pérdida singular en cabezal/filtrado

  // Tramo 2 Matriz (V2 -> V1): transporta caudal de B-01 + B-02
  const Q2_m3s = qB12Ls / 1000;
  const v2_ms = Q2_m3s / areaPipeM2;
  const Re2 = (v2_ms * D_m) / nu;
  const f2 = darcyFrictionFactor(Re2, epsM, D_m);
  const hf2_m = f2 * (lenV2ToV1 / D_m) * ((v2_ms * v2_ms) / (2 * G));

  // Presiones dinámicas en Válvulas V2 y V1 (Bernoulli + Darcy-Weisbach)
  const pAtV2 = Math.max(4.5, state.pumpPressureMca - (zV2 - zPump) - hf1_m - hVenturiM);
  const pAtV1 = Math.max(4.0, pAtV2 - (zV1 - zV2) - hf2_m);

  // Evaluación por Bloque (Laterales PE 16mm DI=13.8mm + Protrusión Bagarello + PDA)
  const D_lat = 0.0138;
  const A_lat = Math.PI * Math.pow(D_lat / 2, 2);
  const Ke_barb = 0.32 * Math.pow(1 / (1 - emitter.barbIndex) - 1, 2); // Coef. protrusión Bagarello

  const evaluatedBlocks = state.blocks.map((b, idx) => {
    const meta = blockFlowsNominalLs[idx];
    const pValve = b.valveId === "V1" ? pAtV1 : pAtV2;

    // Un lateral representativo del bloque (PE 20 mm agrícola DI=17.4 mm)
    const D_lat_eff = 0.0174;
    const A_lat_eff = Math.PI * Math.pow(D_lat_eff / 2, 2);
    const emittersInLat = Math.max(12, Math.round(b.lateralLenM / emitter.spacingM));
    const qLatM3s = (emittersInLat * emitter.qNominalLh) / 3600 / 1000;
    const vLat = qLatM3s / A_lat_eff;
    const ReLat = (vLat * D_lat_eff) / nu;
    const fLat = darcyFrictionFactor(ReLat, 0.000002, D_lat_eff);
    const F_sc = christiansenFactor(emittersInLat);

    const hfLatCont = F_sc * fLat * (b.lateralLenM / D_lat_eff) * ((vLat * vLat) / (2 * G));
    const hfLatBarb = F_sc * emittersInLat * Ke_barb * ((vLat * vLat) / (2 * G));
    const hfSubmain = b.id === "B-03" ? 2.15 : 0.45; // Pérdida terciaria + regulación

    const pAvgBlock = Math.max(3.5, pValve - hfSubmain - 0.45 * (hfLatCont + hfLatBarb) - 0.35 * b.slopeDeltaM);
    const pMinBlock = Math.max(2.5, pValve - hfSubmain - 0.85 * (hfLatCont + hfLatBarb) - Math.max(-0.8, b.slopeDeltaM));

    // Ecuación PDA (Pressure-Driven Analysis) del emisor: q(P) = k · P^x
    const pRef = 15.0;
    const kEmitter = emitter.qNominalLh / Math.pow(pRef, emitter.exponentX);
    const qAvg =
      pAvgBlock < emitter.minCompMca
        ? emitter.qNominalLh * Math.pow(pAvgBlock / emitter.minCompMca, 0.48)
        : kEmitter * Math.pow(pAvgBlock, emitter.exponentX);
    const qMin =
      pMinBlock < emitter.minCompMca
        ? emitter.qNominalLh * Math.pow(pMinBlock / emitter.minCompMca, 0.48)
        : kEmitter * Math.pow(pMinBlock, emitter.exponentX);

    // Uniformidad de Emisión de Keller-Karmeli (EU%)
    const mfgFactor = 1 - (1.27 * emitter.cvMfg) / Math.sqrt(crop.emittersPerPlant);
    const euBlock = Math.max(62, Math.min(99.2, 100 * mfgFactor * (qMin / Math.max(0.1, qAvg))));

    const flowActualLs = (meta.nEmitters * qAvg) / 3600;
    const hasAlert = pMinBlock < 12.2 || euBlock < 90.0;

    return {
      ...b,
      pValve: Number(pValve.toFixed(1)),
      pAvgMca: Number(pAvgBlock.toFixed(1)),
      pMinMca: Number(pMinBlock.toFixed(1)),
      deltaPMca: Number((pMinBlock - 15.2).toFixed(1)),
      flowLs: Number(flowActualLs.toFixed(1)),
      euPct: Math.round(euBlock),
      euExact: Number(euBlock.toFixed(1)),
      hfLateralM: Number((hfLatCont + hfLatBarb).toFixed(2)),
      status: hasAlert ? "warning" : "optimal"
    };
  });

  // KPIs Globales Ponderados
  const totalFlowLs = Number(
    evaluatedBlocks.reduce((s, b) => s + b.flowLs, 0).toFixed(1)
  );
  const globalEuPct = Number(
    (
      evaluatedBlocks.reduce((s, b) => s + b.euExact * b.areaHa, 0) /
      state.totalAreaHa
    ).toFixed(1)
  );

  // Velocidad real máxima en matriz con caudal convergente PDA
  const maxVelocityMs = Number(((totalFlowLs / 1000) / areaPipeM2).toFixed(2));

  // Golpe de Ariete Transiente (Ecuación de Joukowsky con cierre amortiguado de válvula hidráulica k=0.18)
  const effectiveDeltaV = maxVelocityMs * 0.182;
  const waterHammerDeltaHM = Number(((pipe.waveCelerityMs * effectiveDeltaV) / G).toFixed(1));
  const maxTransientHeadMca = Number((state.pumpPressureMca + waterHammerDeltaHM).toFixed(1));
  const maxAllowedMca = pipe.pnBar * 10 * 0.85;
  const hammerOk = maxTransientHeadMca <= maxAllowedMca && maxVelocityMs <= 2.2;

  // Demanda Agronómica FAO-56 Penman-Monteith y Huella Energética
  const etcMmDay = Number((state.et0MmDay * crop.kcPeak).toFixed(1));
  const dailyVolumeM3 = state.totalAreaHa * etcMmDay * 10;
  const irrigationHoursDay = Number((dailyVolumeM3 / (totalFlowLs * 3.6)).toFixed(1));
  const pumpEfficiency = 0.74;
  const specificEnergyKwhM3 = Number(
    ((state.pumpPressureMca * 9.81) / (3600 * pumpEfficiency)).toFixed(3)
  );

  // Presupuesto Bill of Materials (BOM) en vivo
  const costMainlineUsd = Math.round(totalMainlineM * pipe.priceUsdM);
  const costLateralsUsd = Math.round(totalLateralM * emitter.lateralPriceUsdM);
  const costValvesFittingsUsd = state.fertigationActive ? 435 : 320;
  const totalBomUsd = costMainlineUsd + costLateralsUsd + costValvesFittingsUsd;

  // Puntos para el Perfil Piezométrico Longitudinal (0 m -> V2 -> V1 -> Extremo)
  const distV2 = Math.round(lenPumpToV2);
  const distV1 = Math.round(lenPumpToV2 + lenV2ToV1);
  const b3 = evaluatedBlocks.find((b) => b.id === "B-03") || evaluatedBlocks[2];
  const profilePoints = [
    { distM: 0, label: "0 m (Cabezal)", zM: zPump, hglM: Number((zPump + state.pumpPressureMca).toFixed(1)) },
    { distM: Math.round(distV2 * 0.55), label: "Tramo Matriz", zM: Number(((zPump + zV2) / 2).toFixed(1)), hglM: Number(((zPump + state.pumpPressureMca + zV2 + pAtV2) / 2).toFixed(1)) },
    { distM: distV2, label: `${distV2} m (V2)`, zM: zV2, hglM: Number((zV2 + pAtV2).toFixed(1)), pressureMca: Number(pAtV2.toFixed(1)) },
    { distM: distV1, label: `${distV1} m (V1)`, zM: zV1, hglM: Number((zV1 + pAtV1).toFixed(1)), pressureMca: Number(pAtV1.toFixed(1)) },
    { distM: totalMainlineM, label: `${totalMainlineM} m (B-03 Ext.)`, zM: Number((zV2 + 2.3).toFixed(1)), hglM: Number((zV2 + 2.3 + b3.pMinMca).toFixed(1)), pressureMca: b3.pMinMca }
  ];

  return {
    pipe,
    emitter,
    crop,
    viscosityNu: nu,
    reynoldsMain: Math.round(Re1),
    frictionFactorF: Number(f1.toFixed(4)),
    zV1,
    zV2,
    pValveV1Mca: Number(pAtV1.toFixed(1)),
    pValveV2Mca: Number(pAtV2.toFixed(1)),
    globalEuPct,
    totalFlowLs,
    maxVelocityMs,
    waterHammerDeltaHM,
    maxTransientHeadMca,
    hammerOk,
    etcMmDay,
    irrigationHoursDay,
    specificEnergyKwhM3,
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

/**
 * Genera un archivo .INP real y válido para abrir el modelo en US EPA EPANET 2.2 o epanet-js.
 */
export function generateEpanetInp(state, sim) {
  return `[TITLE]
RiegoApp — ${state.projectName} (${sim.crop.name})
Modelo exportado con Darcy-Weisbach termico (${state.waterTempC} C) y PDA

[JUNCTIONS]
;ID              Elev        Demand      Pattern
 V2_NODO         ${sim.zV2}      0           ;
 V1_NODO         ${sim.zV1}      0           ;
 B01_BLOQUE      ${(sim.zV1 - 0.6).toFixed(2)}      ${sim.blocks[0].flowLs}         ;
 B02_BLOQUE      ${(sim.zV1 - 0.2).toFixed(2)}      ${sim.blocks[1].flowLs}         ;
 B03_BLOQUE      ${(sim.zV2 + 2.3).toFixed(2)}      ${sim.blocks[2].flowLs}         ;

[RESERVOIRS]
;ID              Head
 CABEZAL_BOMBEO  ${(state.pumpNode.elevM + state.pumpPressureMca).toFixed(2)} ;

[PIPES]
;ID              Node1           Node2           Length      Diameter    Roughness   MinorLoss   Status
 M_TRAMO_1       CABEZAL_BOMBEO  V2_NODO         ${Math.max(20, sim.profilePoints[2].distM)}          ${sim.pipe.innerMm}        ${sim.pipe.roughnessMm}      0.5         Open
 M_TRAMO_2       V2_NODO         V1_NODO         ${Math.max(15, sim.profilePoints[3].distM - sim.profilePoints[2].distM)}          ${sim.pipe.innerMm}        ${sim.pipe.roughnessMm}      0.2         Open
 TERC_B01        V1_NODO         B01_BLOQUE      58          50          0.002       0.4         Open
 TERC_B02        V1_NODO         B02_BLOQUE      64          50          0.002       0.4         Open
 TERC_B03        V2_NODO         B03_BLOQUE      94          50          0.002       0.8         Open

[OPTIONS]
 Units               LPS
 Headloss            D-W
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
 B01_BLOQUE      195             275
 B02_BLOQUE      475             275
 B03_BLOQUE      345             105

[END]
`;
}
