// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// paquete.mjs (skill oferta): con contribución 380, extra de 35 y garantía 0.05 × 580 = 29 → queda 316 y pasa.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { evaluar } from "../skills/oferta/scripts/paquete.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "oferta", "scripts", "paquete.mjs");
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
const paquete = (cambios = {}) => ({
  nucleo: { resultado: "Tu bici afinada sin salir de la oficina", incluye: ["frenos", "cambios"] },
  extras: [{ nombre: "Revisión a los 30 días", freno: "no_les_creo", alivio: 2, costo_por_venta: 35, fuente: "estimado" }],
  garantia: { tipo: "devolucion", condicion: "si algo falla en 7 días", tasa_reclamo: 0.05, costo_por_reclamo: 580, fuente_tasa: "estimado" },
  limite: { tipo: "cupo", real: true, motivo: "solo 5 servicios al día", fecha_fin: null },
  nombre: "Afinación sin salir",
  ...cambios,
});

test("paquete: 380 − 35 − 29 = 316 y pasa", () => {
  const r = evaluar(paquete(), 380);
  assert.equal(r.costo_garantia, 29);
  assert.equal(r.contribucion_despues, 316);
  assert.equal(r.pasa, true);
  assert.equal(r.si_para_numeros, "costos=+64");
});

test("paquete: garantía 0.20 × 580 = 116 (30.5 %) no pasa", () => {
  const r = evaluar(paquete({ garantia: { tipo: "devolucion", tasa_reclamo: 0.2, costo_por_reclamo: 580, fuente_tasa: "estimado" } }), 380);
  assert.equal(r.pasa, false);
  assert.equal(r.garantia_pct, 0.305);
});

test("paquete: límite que no es real, 4 extras o extra sin freno no pasan", () => {
  assert.equal(evaluar(paquete({ limite: { tipo: "cupo", real: false } }), 380).pasa, false);
  const x = { nombre: "x", freno: "muy_caro", alivio: 2, costo_por_venta: 1 };
  assert.equal(evaluar(paquete({ extras: [x, x, x, x] }), 380).pasa, false);
  assert.equal(evaluar(paquete({ extras: [{ ...x, freno: "porque si" }] }), 380).pasa, false);
  assert.equal(evaluar(paquete({ limite: { tipo: "fecha", real: true, fecha_fin: null } }), 380).pasa, false);
});

test("paquete: alivio 1 avisa que sobra; tasa estimada avisa medirla", () => {
  const r = evaluar(paquete({ extras: [{ nombre: "Calcomanía", freno: "no_les_creo", alivio: 1, costo_por_venta: 5 }] }), 380);
  assert.ok(r.avisos.some((a) => a.includes("sobra")));
  assert.ok(r.avisos.some((a) => a.includes("20 ventas")));
});

test("paquete: CLI escribe el resultado y respeta salidas", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "paq-"));
  const p = path.join(dir, "paquete.json");
  const res = path.join(dir, "resultado.json");
  const out = path.join(dir, "paquete-resultado.json");
  fs.writeFileSync(p, JSON.stringify(paquete()));
  fs.writeFileSync(res, JSON.stringify({ contribucion_ponderada: 380 }));
  assert.equal(correr(["--paquete", p, "--resultado", res, "--salida", out]).status, 0);
  assert.equal(JSON.parse(fs.readFileSync(out, "utf8")).contribucion_despues, 316);
  fs.writeFileSync(p, JSON.stringify(paquete({ limite: { tipo: "cupo", real: false } })));
  assert.equal(correr(["--paquete", p, "--resultado", res]).status, 1);
  assert.equal(correr(["--paquete", p]).status, 2);
  assert.equal(correr(["--help"]).status, 0);
});
