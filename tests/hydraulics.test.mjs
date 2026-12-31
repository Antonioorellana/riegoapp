import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PROJECT_STATE } from "../js/project-data.js";
import {
  runHydraulicSimulation,
  generateEpanetInp,
  kinematicViscosityM2s
} from "../js/hydraulics-engine.js";
import {
  parseAsciiDxf,
  generateSampleAutocadDxf,
  applyCadToProjectState,
  exportProjectToDxf
} from "../js/cad-importer.js";
import {
  runAgronomicAndIndapDesign,
  indapHazenWilliamsUnitJ,
  indapChristiansenFactor
} from "../js/agronomy-indap.js";
import {
  latLonToUtm,
  utmToLatLon,
  svgPointToLatLon,
  latLonToSvgPoint
} from "../js/geo-map.js";

test("Escenario base Fundo San José converge con parámetros Darcy-Weisbach y BOM exacto", () => {
  const sim = runHydraulicSimulation(DEFAULT_PROJECT_STATE);
  assert.equal(sim.bom.mainlineMeters, 240);
  assert.equal(sim.bom.lateralMeters, 5700);
  assert.equal(sim.bom.totalBomUsd, 1840);
  assert.ok(sim.globalEuPct >= 95, "Uniformidad global EU% debe superar 95%");
  assert.ok(Math.abs(sim.pValveV1Mca - 15.2) <= 0.4, "Presión en V1 debe rondar 15.2 m.c.a.");
  assert.equal(sim.blocks[0].status, "optimal");
  assert.equal(sim.blocks[1].status, "optimal");
  assert.equal(sim.blocks[2].status, "warning");
});

test("Variables libres personalizadas (tubería, emisor, Hazen-Williams y bloques) recalculan todo el modelo", () => {
  const customState = structuredClone(DEFAULT_PROJECT_STATE);
  customState.frictionMethod = "hazen";
  customState.pipeId = "custom";
  customState.pipeParams.innerMm = 140.0;
  customState.pipeParams.hazenC = 148;
  customState.pipeParams.priceUsdM = 5.5;
  customState.mainlineLengthOverrideM = 500;
  customState.emitterId = "custom";
  customState.emitterParams.qNominalLh = 2.4;
  customState.emitterParams.spacingM = 0.5;
  customState.emitterParams.linesPerRow = 2;
  customState.cropParams.rowSpacingM = 4.0;
  customState.pumpPressureMca = 30.0;

  const sim = runHydraulicSimulation(customState);
  assert.equal(sim.method, "hazen");
  assert.equal(sim.bom.mainlineMeters, 500);
  assert.equal(sim.bom.costMainlineUsd, 2750);
  assert.ok(sim.blocks.every((b) => b.status === "optimal"));
  const inp = generateEpanetInp(customState, sim);
  assert.match(inp, /Headloss\s+H-W/);
});

test("Importador y exportador AutoCAD .DXF procesa capas, calcula hectáreas y hace round-trip", () => {
  const dxfText = generateSampleAutocadDxf();
  const parsed = parseAsciiDxf(dxfText, "Muestra_AutoCAD.dxf");
  assert.ok(parsed.layers.length >= 4, "Debe detectar capas CURVAS_NIVEL, BLOQUES_RIEGO, TUBERIA_MATRIZ, VALVULAS");

  const roles = {};
  parsed.layers.forEach((l) => {
    roles[l.name] = l.suggestedRole;
  });

  const nextState = applyCadToProjectState(parsed, roles, 1.0, structuredClone(DEFAULT_PROJECT_STATE));
  assert.equal(nextState.blocks.length, 4, "Debe importar los 4 polígonos cerrados como bloques de riego");
  assert.ok(nextState.totalAreaHa > 2.0, "Debe calcular superficie real en hectáreas por fórmula de Gauss");

  const sim = runHydraulicSimulation(nextState);
  const exportedDxf = exportProjectToDxf(nextState, sim);
  const reparsed = parseAsciiDxf(exportedDxf, "Exportado.dxf");
  assert.ok(reparsed.entities.length >= 6);
});

test("Corrección térmica y de fertirriego ajusta viscosidad cinemática físicamente", () => {
  assert.ok(kinematicViscosityM2s(10, false) > kinematicViscosityM2s(30, false));
  assert.ok(kinematicViscosityM2s(20, true) > kinematicViscosityM2s(20, false));
});

test("Diseño Agronómico Oficial INDAP (RLAF y Aspersión), Cuadros 1–7 y Presupuesto CLP/UF Ley 18.450", () => {
  const state = structuredClone(DEFAULT_PROJECT_STATE);
  const sim = runHydraulicSimulation(state);
  const agro = runAgronomicAndIndapDesign(state, sim);

  // Ecuaciones agronómicas INDAP RLAF (Ef = 90%, ET0 = 6.35, Kc = 0.85 => ETc = 5.40, LB = 6.00)
  assert.equal(agro.appEffPct, 90);
  assert.equal(agro.etcMmDay, 5.4);
  assert.equal(agro.grossDepthLbMm, 6.0);
  assert.ok(agro.precipMmH > 0 && agro.precipMmH <= agro.vibMmH, "Precipitación debe ser menor a infiltración básica Vib");
  assert.equal(agro.cuadro1Rows.length, 3, "Cuadro 1 INDAP debe listar los 3 bloques");
  assert.ok(agro.cuadro7ResumenHidraulico.adtRequeridaM > 15, "Cuadro 7 INDAP debe calcular Altura Dinámica Total ADT");

  // Presupuesto en Pesos Chilenos ($ CLP) y UF con bonificación INDAP (90%)
  assert.ok(agro.budgetClp.totalPostuladoClp > 3000000, "Presupuesto total debe estar en millones de pesos chilenos CLP");
  assert.equal(
    agro.budgetClp.bonificacionEstatalClp + agro.budgetClp.aporteAgricultorClp,
    agro.budgetClp.totalPostuladoClp
  );
  assert.equal(agro.budgetClp.requestedSubsidyPct, 90);

  // Ecuación 9 Hazen-Williams INDAP y Christiansen β=1.75
  const j = indapHazenWilliamsUnitJ(36, 100, 150);
  assert.ok(Math.abs(j - 0.01457) < 0.0005, "Ecuación 9 INDAP debe coincidir con Hazen-Williams métrico");
  const f = indapChristiansenFactor(50, 1.75);
  assert.ok(f > 0.36 && f < 0.39, "Factor Christiansen INDAP con beta=1.75 debe rondar 0.374");

  // Exportación DXF con Cuadros Oficiales INDAP 1, 2 y 7 incluidos en el plano
  const dxfIndap = exportProjectToDxf(state, sim, agro);
  assert.match(dxfIndap, /INDAP_CUADROS_OFICIALES/);
  assert.match(dxfIndap, /CUADRO 1 INDAP/);
  assert.match(dxfIndap, /CUADRO 7 INDAP/);
  assert.match(dxfIndap, /CLP/);
});

test("Conversión geodésica bidireccional WGS84 (Lat/Lon <-> UTM Husos 18S y 19S Chile) es exacta", () => {
  // Quillota / San Pedro (Huso 19S)
  const utmQuillota = latLonToUtm(-32.9038, -71.2312);
  assert.equal(utmQuillota.zoneStr, "19S");
  assert.ok(utmQuillota.eastingM > 290000 && utmQuillota.eastingM < 293000);
  assert.ok(utmQuillota.northingM > 6356000 && utmQuillota.northingM < 6359000);

  const backQuillota = utmToLatLon(utmQuillota.eastingM, utmQuillota.northingM, utmQuillota.zoneStr);
  assert.ok(Math.abs(backQuillota.lat - -32.9038) < 0.0002);
  assert.ok(Math.abs(backQuillota.lon - -71.2312) < 0.0002);

  // Osorno (Huso 18S, longitud < -72°)
  const utmOsorno = latLonToUtm(-40.5740, -73.1335);
  assert.equal(utmOsorno.zoneStr, "18S");
  const backOsorno = utmToLatLon(utmOsorno.eastingM, utmOsorno.northingM, "18S");
  assert.ok(Math.abs(backOsorno.lat - -40.5740) < 0.0002);
  assert.ok(Math.abs(backOsorno.lon - -73.1335) < 0.0002);

  // Proyección métrica local SVG <-> Lat/Lon reversible
  const ll = svgPointToLatLon(450, 120, -32.9038, -71.2312, 0.541);
  const pt = latLonToSvgPoint(ll.lat, ll.lon, -32.9038, -71.2312, 0.541);
  assert.ok(Math.abs(pt.x - 450) <= 0.2 && Math.abs(pt.y - 120) <= 0.2);
});
