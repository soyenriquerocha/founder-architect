// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// cuenta-regresiva.mjs (skill lanzamiento). Caso a mano: A (3) → B (5) → C (2) y D (4) suelta. La cadena larga
// dura 10 días. Salida en 10 días: A, B, C críticas con holgura 0 y D con 10 − 4 = 6. En 8: no llegas, fecha más
// temprana = hoy + 10. En 11: holgura 1 en la cadena → sin_aire.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { calcular, aDia, aIso } from "../skills/lanzamiento/scripts/cuenta-regresiva.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "lanzamiento", "scripts", "cuenta-regresiva.mjs");
const HOY = "2027-03-01";
const mas = (n) => aIso(aDia(HOY) + n);
const tareas = (dias) => ({
  fecha_lanzamiento: mas(dias),
  tareas: [
    { id: "A", tarea: "Permiso", dias: 3, depende_de: [], frente: "permisos" },
    { id: "B", tarea: "Producto", dias: 5, depende_de: ["A"], frente: "producto" },
    { id: "C", tarea: "Ensayo", dias: 2, depende_de: ["B"], frente: "ensayo" },
    { id: "D", tarea: "Lona", dias: 4, depende_de: [], frente: "marca" },
  ],
});
const por = (r, id) => r.tareas.find((t) => t.id === id);

test("cuenta regresiva: salida en 10 días → A, B, C críticas con holgura 0 y D con 6", () => {
  const r = calcular(tareas(10), HOY);
  assert.equal(r.pasa, true);
  assert.deepEqual(r.ruta_critica, ["A", "B", "C"]);
  for (const id of ["A", "B", "C"]) assert.equal(por(r, id).holgura, 0);
  assert.equal(por(r, "D").holgura, 6);
  assert.equal(por(r, "D").critica, false);
});

test("cuenta regresiva: fechas en ISO y encadenadas", () => {
  const r = calcular(tareas(10), HOY);
  assert.equal(por(r, "A").inicio_temprano, "2027-03-01");
  assert.equal(por(r, "B").inicio_temprano, "2027-03-04");
  assert.equal(por(r, "C").fin_temprano, "2027-03-11");
  for (const t of r.tareas) assert.match(t.inicio_tardio, /^\d{4}-\d{2}-\d{2}$/);
});

test("cuenta regresiva: salida en 8 días → no_llegas y fecha más temprana = hoy + 10", () => {
  const r = calcular(tareas(8), HOY);
  assert.equal(r.pasa, false);
  assert.equal(r.no_llegas, true);
  assert.equal(r.fecha_mas_temprana, mas(10));
  assert.ok(r.avisos.some((a) => a.id === "no_llegas"));
});

test("cuenta regresiva: salida en 11 días → holgura 1 y sin_aire", () => {
  const r = calcular(tareas(11), HOY);
  assert.equal(r.pasa, true);
  assert.equal(por(r, "A").holgura, 1);
  assert.ok(r.avisos.some((a) => a.id === "sin_aire" && a.tarea === "A"));
});

test("cuenta regresiva: un ciclo o una dependencia que no existe no pasan", () => {
  const ciclo = tareas(10);
  ciclo.tareas[0].depende_de = ["C"];
  assert.equal(calcular(ciclo, HOY).pasa, false);
  const huerfana = tareas(10);
  huerfana.tareas[3].depende_de = ["Z"];
  const r = calcular(huerfana, HOY);
  assert.equal(r.pasa, false);
  assert.match(r.errores[0], /no existe/);
});

test("cuenta regresiva (CLI): 0 si llegas, 1 si no, 2 con una fecha inválida", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "regresiva-"));
  const f = path.join(dir, "tareas.json");
  const salida = path.join(dir, "ruta.json");
  fs.writeFileSync(f, JSON.stringify(tareas(10)));
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--tareas", f, "--hoy", HOY, "--salida", salida], { encoding: "utf8" }).status, 0);
  assert.ok(Array.isArray(JSON.parse(fs.readFileSync(salida, "utf8")).semanas));
  fs.writeFileSync(f, JSON.stringify(tareas(8)));
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--tareas", f, "--hoy", HOY], { encoding: "utf8" }).status, 1);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--tareas", f, "--hoy", "2027-02-30"], { encoding: "utf8" }).status, 2);
});

test("cuenta regresiva: con holgura negativa sin_aire dice cuántos días faltan, no «-2 día(s) de margen»", () => {
  const r = calcular({ fecha_lanzamiento: mas(8), tareas: [
    { id: "A", tarea: "Permiso", dias: 3, depende_de: [] },
    { id: "B", tarea: "Producto", dias: 7, depende_de: ["A"] },
  ] }, HOY);
  const b = r.avisos.find((a) => a.id === "sin_aire" && a.tarea === "B");
  assert.equal(por(r, "B").holgura, -2);
  assert.ok(b, JSON.stringify(r.avisos));
  assert.match(b.texto, /le faltan 2 día\(s\)/);
  assert.doesNotMatch(b.texto, /-\d/);
});
