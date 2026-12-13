// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// capacidad.mjs (skill operaciones). Cifras a mano con 75 minutos por venta, 6 días y 30 horas:
// plan 4 al día → 4 × 6 × 75 / 60 = 30 h, ocupación 1.00; sostenibles 30 × 0.8 × 60 / (75 × 6) = 3.2;
// mes 1 a 1 al día → 7.5 h, ocupación 0.25.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { calcular } from "../skills/operaciones/scripts/capacidad.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "operaciones", "scripts", "capacidad.mjs");
const ejemplo = () => ({
  minutos_por_venta: { producir: 45, entregar: 20, administrar: 10 },
  personas: [{ nombre: "Ana", horas_semana: 30 }],
  dias_semana: 6,
  ventas_dia_mes1: 1,
  ventas_dia_plan: 4,
});
const ids = (r) => r.avisos.map((a) => a.id);

test("capacidad: plan de 4 al día pide 30 horas, ocupación 1.00 y avisa sin_aire", () => {
  const r = calcular(ejemplo(), { capacidad_dia: 5 });
  assert.equal(r.plan.horas_necesarias, 30);
  assert.equal(r.plan.ocupacion, 1);
  assert.ok(ids(r).includes("sin_aire"));
  assert.ok(!ids(r).includes("no_alcanza"));
});

test("capacidad: aguanta 3.2 ventas al día y eso no coincide con una capacidad de 5", () => {
  const r = calcular(ejemplo(), { capacidad_dia: 5 });
  assert.equal(r.ventas_dia_sostenibles, 3.2);
  assert.ok(ids(r).includes("capacidad_no_coincide"));
  assert.ok(!ids(calcular(ejemplo(), { capacidad_dia: 3 })).includes("capacidad_no_coincide"));
});

test("capacidad: el primer mes pide 7.5 horas con ocupación 0.25", () => {
  const r = calcular(ejemplo());
  assert.equal(r.mes1.horas_necesarias, 7.5);
  assert.equal(r.mes1.ocupacion, 0.25);
});

test("capacidad: dos personas suman horas", () => {
  const c = ejemplo();
  c.personas.push({ nombre: "Beto", horas_semana: 20 });
  const r = calcular(c);
  assert.equal(r.horas_disponibles_semana, 50);
  assert.equal(r.plan.ocupacion, 0.6);
});

test("capacidad: 5 al día no alcanza; un plan muy bajo avisa sobra_gente", () => {
  const c = ejemplo();
  c.ventas_dia_plan = 5;
  assert.ok(ids(calcular(c)).includes("no_alcanza"));
  const d = ejemplo();
  d.ventas_dia_plan = 1;
  assert.ok(ids(calcular(d)).includes("sobra_gente"));
});

test("capacidad: minutos en 0 no pasa", () => {
  const c = ejemplo();
  c.minutos_por_venta = { producir: 0, entregar: 0, administrar: 0 };
  assert.equal(calcular(c).pasa, false);
});

test("capacidad (CLI): 0 con el ejemplo, 1 con minutos en 0, 2 con una opción desconocida", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "capacidad-"));
  const f = path.join(dir, "capacidad.json");
  fs.writeFileSync(f, JSON.stringify(ejemplo()));
  const salida = path.join(dir, "capacidad-resultado.json");
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--capacidad", f, "--salida", salida], { encoding: "utf8" }).status, 0);
  assert.equal(JSON.parse(fs.readFileSync(salida, "utf8")).plan.horas_necesarias, 30);
  const c = ejemplo();
  c.minutos_por_venta = { producir: 0 };
  fs.writeFileSync(f, JSON.stringify(c));
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--capacidad", f], { encoding: "utf8" }).status, 1);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--capacidad", f, "--rapido"], { encoding: "utf8" }).status, 2);
});
