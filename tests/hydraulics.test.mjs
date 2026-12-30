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
