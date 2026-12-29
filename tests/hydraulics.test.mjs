import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PROJECT_STATE } from "../js/project-data.js";
import {
  runHydraulicSimulation,
  generateEpanetInp,
  kinematicViscosityM2s
} from "../js/hydraulics-engine.js";

test("Escenario base Fundo San José converge con parámetros Darcy-Weisbach y BOM exacto", () => {
  const sim = runHydraulicSimulation(DEFAULT_PROJECT_STATE);
  assert.equal(sim.bom.mainlineMeters, 240);
  assert.equal(sim.bom.lateralMeters, 5700);
  assert.equal(sim.bom.totalBomUsd, 1840);
  assert.ok(sim.globalEuPct >= 95, "Uniformidad global EU% debe superar 95%");
  assert.ok(Math.abs(sim.pValveV1Mca - 15.2) <= 0.3, "Presión en V1 debe rondar 15.2 m.c.a.");
  assert.equal(sim.blocks[0].status, "optimal");
  assert.equal(sim.blocks[1].status, "optimal");
  assert.equal(sim.blocks[2].status, "warning");
  assert.equal(sim.hammerOk, true);
});

test("Auto-Optimización estabiliza presión en Bloque B-03 y mantiene golpe de ariete seguro", () => {
  const optState = {
    ...structuredClone(DEFAULT_PROJECT_STATE),
    pipeId: "pvco-110",
    pumpPressureMca: 26.2
  };
  const sim = runHydraulicSimulation(optState);
  assert.ok(sim.blocks.every((b) => b.status === "optimal"), "Todos los bloques deben quedar en estado óptimo");
  assert.equal(sim.hammerOk, true);
});

test("Corrección térmica y de fertirriego ajusta viscosidad cinemática físicamente", () => {
  const nuCold = kinematicViscosityM2s(10, false);
  const nuWarm = kinematicViscosityM2s(30, false);
  const nuFert = kinematicViscosityM2s(20, true);
  const nuClean = kinematicViscosityM2s(20, false);
  assert.ok(nuCold > nuWarm, "Agua fría debe tener mayor viscosidad cinemática");
  assert.ok(nuFert > nuClean, "Solución de fertirriego debe incrementar viscosidad");
});

test("Exportador genera modelo .INP válido para US EPA EPANET 2.2 (D-W + PDA)", () => {
  const sim = runHydraulicSimulation(DEFAULT_PROJECT_STATE);
  const inp = generateEpanetInp(DEFAULT_PROJECT_STATE, sim);
  assert.match(inp, /\[JUNCTIONS\]/);
  assert.match(inp, /Headloss\s+D-W/);
  assert.match(inp, /Demand Model\s+PDA/);
  assert.match(inp, /\[END\]/);
});
