// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// sensibilidad.mjs (skill precios): Van Westendorp con la encuesta de ejemplo, confirmada a mano.
//
// A mano, con assets/encuesta.ejemplo.csv (16 filas):
//   límite bajo: en 300, R = 1/16 (solo un «regalado» ≥ 300) y 1 − G = 1/16 (solo una «ganga» < 300): cruce en 300.
//   límite alto: en 650, 1 − C = 1/16 (solo un «caro» > 650) y P = 1/16 (un «prohibitivo» ≤ 650): cruce en 650.
//   óptimo: R = 0 y P = 0 en todos los precios de 310 a 640 (tramo plano; en 300 R = 1/16 > P = 0 y en 650 P = 1/16 > 0):
//   no hay cruce único → punto medio (310 + 640) / 2 = 475, con aviso y el tramo guardado.
//   indiferencia: en 450, G = 1/16 y C = 0; en 480, G = 0 y C = 1/16 → t = 0.5 → 465.
//   medianas: regalado (200 + 210) / 2 = 205 · ganga (360 + 370) / 2 = 365 · caro 570 · prohibitivo 810.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { analizar, leerCsv } from "../skills/precios/scripts/sensibilidad.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "precios", "scripts", "sensibilidad.mjs");
const CSV = path.join(RAIZ, "skills", "precios", "assets", "encuesta.ejemplo.csv");
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
const filas = () => {
  const f = leerCsv(fs.readFileSync(CSV, "utf8"));
  return f.slice(1).map((x) => ({ regalado: x[0], ganga: x[1], caro: x[2], prohibitivo: x[3] }));
};

test("sensibilidad: el ejemplo da los cuatro puntos y las medianas", () => {
  const r = analizar(filas());
  assert.equal(r.limite_bajo, 300);
  assert.equal(r.limite_alto, 650);
  assert.equal(r.precio_optimo, 475);
  assert.deepEqual(r.tramos_planos.precio_optimo, [310, 640]);
  assert.ok(r.avisos.some((a) => a.includes("no hay cruce único")));
  assert.equal(r.precio_indiferencia, 465);
  assert.deepEqual(r.medianas, { regalado: 205, ganga: 365, caro: 570, prohibitivo: 810 });
});

test("sensibilidad: multiplicar los precios por 2.5 multiplica los cuatro puntos", () => {
  const a = analizar(filas());
  const b = analizar(filas().map((f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Number(v) * 2.5]))));
  for (const k of ["limite_bajo", "limite_alto", "precio_optimo", "precio_indiferencia"]) assert.ok(Math.abs(b[k] - a[k] * 2.5) < 0.01, k);
});

test("sensibilidad: los puntos quedan dentro del rango", () => {
  const r = analizar(filas());
  assert.ok(r.limite_bajo <= r.precio_optimo && r.precio_optimo <= r.limite_alto);
  assert.ok(r.limite_bajo <= r.precio_indiferencia && r.precio_indiferencia <= r.limite_alto);
});

test("sensibilidad: filas fuera de orden o incompletas se descartan y se cuentan", () => {
  const r = analizar([...filas(), { regalado: 500, ganga: 300, caro: 600, prohibitivo: 700 }, { regalado: 100, ganga: "", caro: 300, prohibitivo: 400 }]);
  assert.equal(r.n_validas, 16);
  assert.equal(r.descartadas, 2);
});

test("sensibilidad: 11 válidas no alcanzan (salida 1); 16 llevan aviso de muestra chica", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vw-"));
  const f = path.join(dir, "e.csv");
  fs.writeFileSync(f, fs.readFileSync(CSV, "utf8").trim().split("\n").slice(0, 12).join("\n") + "\n");
  assert.equal(correr(["--csv", f]).status, 1);
  assert.ok(analizar(filas()).avisos.some((a) => a.includes("muestra chica")));
});

test("sensibilidad: más de 30 % descartadas prende aviso", () => {
  const malas = Array.from({ length: 8 }, () => ({ regalado: 900, ganga: 100, caro: 50, prohibitivo: 10 }));
  const r = analizar([...filas(), ...malas]);
  assert.ok(r.avisos.some((a) => a.includes("descartó")));
});

test("sensibilidad: posición del precio actual", () => {
  assert.equal(analizar(filas(), { precioActual: 580 }).posicion_precio_actual, "dentro");
  assert.equal(analizar(filas(), { precioActual: 250 }).posicion_precio_actual, "debajo");
  assert.equal(analizar(filas(), { precioActual: 700 }).posicion_precio_actual, "encima");
});

test("sensibilidad: lee un panel e ignora controles y respuestas sin precios", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vw-panel-"));
  fs.mkdirSync(path.join(dir, "respuestas"));
  const personas = [];
  filas().forEach((f, i) => {
    const id = `C${String(i + 1).padStart(3, "0")}`;
    personas.push({ id, control: false });
    const precios = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Number(v)]));
    fs.writeFileSync(path.join(dir, "respuestas", `${id}.json`), JSON.stringify({ id, precios }));
  });
  personas.push({ id: "C017", control: true }, { id: "C018", control: false });
  fs.writeFileSync(path.join(dir, "respuestas", "C017.json"), JSON.stringify({ id: "C017", precios: { regalado: 1, ganga: 2, caro: 3, prohibitivo: 4 } }));
  fs.writeFileSync(path.join(dir, "respuestas", "C018.json"), JSON.stringify({ id: "C018" }));
  fs.writeFileSync(path.join(dir, "panel.json"), JSON.stringify({ personas }));
  const r = correr(["--panel", dir, "--json"]);
  assert.equal(r.status, 0, r.stderr);
  const res = JSON.parse(r.stdout);
  assert.equal(res.fuente, "simulada");
  assert.equal(res.n_validas, 16);
  assert.equal(res.limite_bajo, 300);
});

test("sensibilidad: --help 0, opción desconocida 2, sin fuente 2", () => {
  assert.equal(correr(["--help"]).status, 0);
  assert.equal(correr(["--otra"]).status, 2);
  assert.equal(correr([]).status, 2);
});

test("sensibilidad: sin tramo plano no hay aviso de cruce único (curvas que sí se traslapan)", () => {
  // «regalado» de 100 a 320 y «prohibitivo» de 250 a 470 se traslapan: R y P se cruzan entre 280 y 290, sin tramo.
  const f = Array.from({ length: 12 }, (_, i) => ({ regalado: 100 + i * 20, ganga: 150 + i * 20, caro: 200 + i * 20, prohibitivo: 250 + i * 20 }));
  const r = analizar(f);
  assert.ok(!r.avisos.some((a) => a.includes("no hay cruce único en precio_optimo")));
  assert.equal(r.tramos_planos.precio_optimo, undefined);
});

test("sensibilidad: CSV con «;» (Excel en configuración regional de Argentina o España) se lee igual", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vw-pc-"));
  const f = path.join(dir, "e.csv");
  fs.writeFileSync(f, fs.readFileSync(CSV, "utf8").replace(/,/g, ";"));
  const s = correr(["--csv", f, "--json"]);
  assert.equal(s.status, 0, s.stderr);
  assert.equal(JSON.parse(s.stdout).limite_bajo, 300);
});

test("sensibilidad: CSV sin las columnas explica qué encontró y qué separadores acepta", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vw-mal-"));
  const f = path.join(dir, "e.csv");
  fs.writeFileSync(f, "a\tb\n1\t2\n");
  const s = correr(["--csv", f]);
  assert.equal(s.status, 1);
  assert.match(s.stderr, /«;»/);
});

test("sensibilidad: --precio-actual 45.000 sale con 2 y sugiere 45000 (no lo lee como 45)", () => {
  for (const [v, sug] of [["45.000", "45000"], ["1,200", "1200"]]) {
    const r = correr(["--csv", CSV, "--precio-actual", v]);
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.ok(r.stderr.includes(`sin separador: ${sug}`), r.stderr);
  }
  const ok = correr(["--csv", CSV, "--precio-actual", "580", "--json"]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(JSON.parse(ok.stdout).precio_actual, 580);
});
