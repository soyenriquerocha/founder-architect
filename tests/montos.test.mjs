// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// montos.mjs: el lector de montos que comparten sensibilidad.mjs (precios), panel.mjs (panel-compradores) y
// competidores.mjs (competencia).
// El punto de miles de Colombia, Argentina y Chile nunca se lee como decimal: o se lee bien, o se rechaza con aviso.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { leerMonto } from "../skills/precios/scripts/montos.mjs";
import { filasDeCsv } from "../skills/precios/scripts/sensibilidad.mjs";
import { leerOferta } from "../skills/panel-compradores/scripts/panel.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SENS = path.join(RAIZ, "skills", "precios", "scripts", "sensibilidad.mjs");

test("montos: las tres copias (precios, panel-compradores y competencia) son idénticas byte a byte", () => {
  const a = fs.readFileSync(path.join(RAIZ, "skills", "precios", "scripts", "montos.mjs"));
  for (const skill of ["panel-compradores", "competencia"]) {
    const b = fs.readFileSync(path.join(RAIZ, "skills", skill, "scripts", "montos.mjs"));
    assert.ok(a.equals(b), `copia montos.mjs de precios a ${skill}`);
  }
});

test("montos: CSV con «;» lee miles con punto y decimales con coma (COP, ARS, CLP)", () => {
  const casos = { "1.500": 1500, "45.000": 45000, "2.500.000": 2500000, "1.200,50": 1200.5, "12,5": 12.5, "580": 580, "COP 45.000": 45000, "$ 1.500": 1500, "12.5": 12.5 };
  for (const [t, v] of Object.entries(casos)) assert.deepEqual(leerMonto(t, "puntoycoma"), { valor: v, error: null }, t);
});

test("montos: CSV con «,» rechaza por ambiguo lo que trae separador de miles", () => {
  for (const t of ["20.000", "1.500", "1,500"]) {
    const r = leerMonto(t, "coma");
    assert.ok(Number.isNaN(r.valor), t);
    assert.match(r.error, /ambiguo/, t);
  }
  assert.deepEqual(leerMonto("22000", "coma"), { valor: 22000, error: null });
  assert.deepEqual(leerMonto("12.5", "coma"), { valor: 12.5, error: null });
});

test("montos: modo estricto (encabezado) se niega ante cualquier separador de miles y sugiere el número", () => {
  for (const [t, sug] of [["45.000", "45000"], ["1.200,50", "1200.50"], ["1,200.50", "1200.50"]]) {
    const r = leerMonto(t, "estricto");
    assert.ok(Number.isNaN(r.valor), t);
    assert.ok(r.error.includes(sug), `${t}: ${r.error}`);
  }
  assert.equal(leerMonto("45000", "estricto").valor, 45000);
  assert.equal(leerMonto("580.50", "estricto").valor, 580.5);
  assert.equal(leerMonto("580,5", "estricto").valor, 580.5);
  assert.deepEqual(leerMonto("", "estricto"), { valor: NaN, error: null });
});

test("sensibilidad: CSV con «;» y miles con punto da el rango en miles, no en unidades", () => {
  const filas = ["regalado;ganga;caro;prohibitivo", ...Array.from({ length: 14 }, (_, i) => `${1 + (i % 3)}.500;2.000;3.000;4.500`)].join("\n");
  const f = filasDeCsv(filas);
  assert.deepEqual(f[0], { regalado: 1500, ganga: 2000, caro: 3000, prohibitivo: 4500 });
});

test("sensibilidad: CSV con «,» y montos como 20.000 se niega (salida 1) y dice la fila", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "montos-"));
  const csv = path.join(dir, "e.csv");
  const filas = ["regalado,ganga,caro,prohibitivo", "20.000,30.000,45.000,60.000", ...Array.from({ length: 13 }, () => "22000,31000,46000,61000")];
  fs.writeFileSync(csv, filas.join("\n"));
  const r = spawnSync(process.execPath, [SENS, "--csv", csv], { encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /fila 2, regalado: «20\.000» es ambiguo/);
  assert.doesNotMatch(r.stdout, /Rango aceptable/);
});

test("panel: «Precio: 45.000» con COP (o ARS, CLP) se niega en vez de leer 45", () => {
  for (const [moneda, texto] of [["COP", "45.000"], ["ARS", "1.200,50"], ["CLP", "12.990"]]) {
    const o = leerOferta(`Precio: ${texto}\nMoneda: ${moneda}\n\nAlgo por [PRECIO].\n`);
    assert.ok(o.errores.some((e) => e.includes("separador de miles")), `${moneda} ${texto}: ${o.errores.join(" | ")}`);
  }
  const bien = leerOferta("Precio: 45000\nMoneda: COP\n\nAlgo por [PRECIO].\n");
  assert.deepEqual(bien.errores, []);
  assert.equal(bien.precio, 45000);
});
