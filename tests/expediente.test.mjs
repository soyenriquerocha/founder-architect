// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// expediente.mjs (skill plan-de-negocio): estado de las piezas en trabajo/ y plan compilado. Carpetas temporales.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { estado, compilar, bajarTitulos, leerRecibo, ORDEN } from "../skills/plan-de-negocio/scripts/expediente.mjs";
import { piezasDeTrabajo } from "../skills/plan-de-negocio/scripts/veredicto.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "plan-de-negocio", "scripts", "expediente.mjs");
const proyecto = () => {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), "expediente-"));
  fs.mkdirSync(path.join(p, "trabajo"));
  return p;
};
function pieza(p, carpeta, fecha, est, archivos = {}) {
  const dir = path.join(p, "trabajo", carpeta);
  fs.mkdirSync(dir, { recursive: true });
  const linea = est === "aprobado" ? `aprobado (${fecha})` : est;
  fs.writeFileSync(path.join(dir, "recibo.md"), `# Recibo · ${carpeta}\nFecha: ${fecha} · Estado: ${linea}\nQué es: prueba\n`);
  for (const [n, t] of Object.entries(archivos)) fs.writeFileSync(path.join(dir, n), t);
}
const de = (est, p) => est.piezas.find((x) => x.pieza === p);

test("expediente: la aprobada gana sobre un borrador más nuevo", () => {
  const p = proyecto();
  pieza(p, "2026-12-10-cfo", "2026-12-10", "aprobado");
  pieza(p, "2026-12-12-cfo", "2026-12-12", "borrador");
  const e = de(estado(path.join(p, "trabajo")), "cfo");
  assert.equal(e.estado, "aprobada");
  assert.equal(e.carpeta, "2026-12-10-cfo");
});

test("expediente: oferta aprobada después del panel deja al panel viejo; misma fecha no", () => {
  const p = proyecto();
  pieza(p, "2026-12-10-panel", "2026-12-10", "aprobado");
  pieza(p, "2026-12-11-oferta", "2026-12-11", "aprobado");
  const e = estado(path.join(p, "trabajo"));
  assert.equal(de(e, "panel").vieja, true);
  assert.deepEqual(de(e, "panel").por, ["oferta"]);
  const q = proyecto();
  pieza(q, "2026-12-10-panel", "2026-12-10", "aprobado");
  pieza(q, "2026-12-10-oferta", "2026-12-10", "aprobado");
  assert.equal(de(estado(path.join(q, "trabajo")), "panel").vieja, false);
});

test("expediente: sin cfo marca falta y siguiente es la primera pieza del orden que falta", () => {
  const p = proyecto();
  for (const [i, x] of ["junta", "competencia", "panel", "precios", "oferta"].entries()) pieza(p, `2026-12-0${i + 1}-${x}`, `2026-12-0${i + 1}`, "aprobado");
  // El panel queda viejo por la oferta posterior: siguiente es «panel» (va antes que cfo en el orden).
  const e = estado(path.join(p, "trabajo"));
  assert.equal(de(e, "cfo").estado, "falta");
  assert.equal(e.siguiente.pieza, "panel");
  const q = proyecto();
  pieza(q, "2026-12-01-junta", "2026-12-01", "aprobado");
  pieza(q, "2026-12-02-competencia", "2026-12-02", "aprobado");
  assert.equal(estado(path.join(q, "trabajo")).siguiente.skill, "panel-compradores");
});

test("expediente: una carpeta con nombre desconocido o descartada se ignora", () => {
  const p = proyecto();
  pieza(p, "2026-12-10-demo", "2026-12-10", "aprobado");
  pieza(p, "2026-12-10-cosas", "2026-12-10", "aprobado");
  pieza(p, "2026-12-11-marca", "2026-12-11", "descartado");
  const e = estado(path.join(p, "trabajo"));
  assert.equal(e.piezas.length, ORDEN.length);
  assert.ok(e.piezas.every((x) => x.estado === "falta"));
});

test("expediente: bajarTitulos baja un nivel y no toca bloques de código", () => {
  assert.equal(bajarTitulos("# Uno\n## Dos\n```\n# no\n```"), "## Uno\n### Dos\n```\n# no\n```");
});

test("expediente: compilar baja los títulos, respeta el orden, marca borrador y lista lo que falta", () => {
  const p = proyecto();
  fs.mkdirSync(path.join(p, "memoria"));
  fs.writeFileSync(path.join(p, "memoria", "negocio.md"), "# El negocio de Rueda Lista\n\n- Tipo: servicio\n");
  pieza(p, "2026-12-01-junta", "2026-12-01", "aprobado", { "acta.md": "# Acta\n## Posturas\nTexto de la junta." });
  pieza(p, "2026-12-05-cfo", "2026-12-05", "borrador", { "nota-cfo.md": "# Nota\nCuentas." });
  const salida = path.join(p, "trabajo", "2026-12-12-plan", "plan.md");
  fs.mkdirSync(path.dirname(salida), { recursive: true });
  fs.writeFileSync(path.join(path.dirname(salida), "veredicto.json"), JSON.stringify({ veredicto: "faltan_datos", frase: "Faltan datos", revisiones: [], faltan: [{ id: "alcance_mes", texto: "alcance", skill: "marketing" }] }));
  const r = compilar({ trabajo: path.join(p, "trabajo"), salida });
  const md = r.md;
  assert.match(md, /^# Plan de negocio · Rueda Lista/);
  assert.match(md, /\*\*Faltan datos\.\*\*/);
  assert.match(md, /### Posturas\nTexto de la junta\./);
  assert.doesNotMatch(md, /^#+ Acta$/m);
  assert.match(md, /## 8\. Números \(borrador\)/);
  const pos = ["## 1. Veredicto", "## 2. El negocio", "## 3. Lo que dijo la junta", "## 8. Números", "## 13. Lo que falta"].map((t) => md.indexOf(t));
  assert.ok(pos.every((x, i) => x >= 0 && (i === 0 || x > pos[i - 1])), `orden ${pos}`);
  assert.match(md, /Falta competencia: se hace con la skill competencia/);
  assert.ok(r.faltan.includes("marketing"));
});

test("expediente (CLI): estado --json sale 0; sin subcomando sale 2; carpeta inexistente sale 1", () => {
  const p = proyecto();
  pieza(p, "2026-12-01-junta", "2026-12-01", "aprobado");
  const r = spawnSync(process.execPath, [SCRIPT, "estado", "--trabajo", path.join(p, "trabajo"), "--json"], { encoding: "utf8" });
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(r.stdout).siguiente.pieza, "competencia");
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--trabajo", "x"], { encoding: "utf8" }).status, 2);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "estado", "--trabajo", path.join(p, "no-existe")], { encoding: "utf8" }).status, 1);
});

test("expediente: el ida y vuelta panel → oferta → panel y cfo → operaciones → cfo deja todo al día", () => {
  const p = proyecto();
  pieza(p, "2026-12-14-panel", "2026-12-14", "aprobado");
  pieza(p, "2026-12-15-oferta", "2026-12-15", "aprobado");
  pieza(p, "2026-12-16-panel", "2026-12-16", "aprobado"); // reprueba con el mismo panel
  pieza(p, "2026-12-18-cfo", "2026-12-18", "aprobado");
  pieza(p, "2026-12-19-operaciones", "2026-12-19", "aprobado");
  // Entre cfo y operaciones, cfo sí queda vieja: es la que lee capacidad y costos.
  assert.deepEqual(de(estado(path.join(p, "trabajo")), "cfo").por, ["operaciones"]);
  pieza(p, "2026-12-20-cfo", "2026-12-20", "aprobado"); // recalcula
  const e = estado(path.join(p, "trabajo"));
  for (const x of ["panel", "oferta", "cfo", "operaciones"]) assert.equal(de(e, x).vieja, false, x);
  // Rehacer la oferta otra vez deja viejo al panel, pero nunca al revés: el aviso siempre se puede apagar.
  pieza(p, "2026-12-21-oferta", "2026-12-21", "aprobado");
  const f = estado(path.join(p, "trabajo"));
  assert.equal(de(f, "panel").vieja, true);
  assert.equal(de(f, "oferta").vieja, false);
});

test("expediente: el veredicto en plan.md lleva «En papel; falta la prueba con dinero real» y el resto de alertas", () => {
  const p = proyecto();
  const salida = path.join(p, "trabajo", "2026-12-12-plan", "plan.md");
  fs.mkdirSync(path.dirname(salida), { recursive: true });
  const v = {
    veredicto: "cierran", frase: "Los números cierran", revisiones: [{ id: "caja", estado: "pasa", texto: "Caja suficiente." }], faltan: [],
    alertas: [
      { id: "sin_sueldo_dueno", texto: "Las cuentas no incluyen tu sueldo: si cierran, cierran porque no te pagas." },
      { id: "solo_simulado", texto: "En papel; falta la prueba con dinero real." },
      { id: "pieza_vieja", texto: "La pieza cfo quedó vieja: algo de lo que depende cambió después." },
    ],
  };
  fs.writeFileSync(path.join(path.dirname(salida), "veredicto.json"), JSON.stringify(v));
  const md = compilar({ trabajo: path.join(p, "trabajo"), salida }).md;
  const sec = md.slice(md.indexOf("## 1. Veredicto"), md.indexOf("## 2."));
  assert.match(sec, /\*\*Los números cierran\.\*\*\n\n\*En papel; falta la prueba con dinero real\.\*/);
  assert.match(sec, /Aviso \(sin_sueldo_dueno\): Las cuentas no incluyen tu sueldo/);
  assert.match(sec, /Aviso \(pieza_vieja\)/);
  assert.ok(sec.indexOf("pieza_vieja") < sec.indexOf("Caja suficiente"), "las alertas van antes de las revisiones");
});

test("expediente y veredicto: «**Estado:** aprobado» en negritas se lee como aprobado", () => {
  assert.deepEqual(leerRecibo("# Recibo\n**Fecha:** 2026-12-05 · **Estado:** aprobado (2026-12-05)\n"), { fecha: "2026-12-05", estado: "aprobado" });
  const p = proyecto();
  const dir = path.join(p, "trabajo", "2026-12-05-cfo");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "recibo.md"), "# Recibo\n**Fecha:** 2026-12-05 · **Estado:** aprobado\n");
  assert.equal(piezasDeTrabajo(path.join(p, "trabajo")).elegidas.cfo.estado, "aprobado");
});
