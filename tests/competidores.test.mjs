// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// competidores.mjs (skill competencia): lector de CSV, revisión de filas y estadísticas por unidad de precio.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { leerCsv, revisar, estadisticas, COLUMNAS } from "../skills/competencia/scripts/competidores.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "competencia", "scripts", "competidores.mjs");
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
const ENC = COLUMNAS.join(",");
// Filas inventadas para estas pruebas: talleres de bici en una ciudad cualquiera.
const fila = (nombre, tipo, precio, unidad, fuente = "lo_pego_la_persona", fecha = "2026-12-01") =>
  `${nombre},${tipo},colonia,afinación,${precio},${unidad},oficinistas,rápido,tardan,${fuente},,${fecha}`;
const BUENO = [ENC,
  fila("Taller Uno", "mismo_producto", 450, "servicio"),
  fila("Taller Dos", "mismo_producto", 520, "servicio"),
  fila("Bici Móvil", "otra_forma", 600, "servicio"),
  fila("Club de ruta", "otra_forma", 300, "mes"),
  fila("Lo hace solo", "por_su_cuenta", "", ""),
].join("\n");

test("competidores: el lector respeta comillas, comas y saltos de línea dentro de un campo", () => {
  const f = leerCsv('a,b,c\n"uno, dos","línea 1\nlínea 2","dice ""hola"""\n');
  assert.deepEqual(f[1], ["uno, dos", "línea 1\nlínea 2", 'dice "hola"']);
});

test("competidores: un mapa completo pasa", () => {
  const r = revisar(BUENO, { hoy: "2026-12-12" });
  assert.equal(r.pasa, true, r.errores.join("; "));
  assert.equal(r.directos, 4);
});

test("competidores: fila sin fuente o con tipo inválido no pasa", () => {
  assert.equal(revisar(BUENO.replace("Taller Uno,mismo_producto,colonia,afinación,450,servicio,oficinistas,rápido,tardan,lo_pego_la_persona", "Taller Uno,mismo_producto,colonia,afinación,450,servicio,oficinistas,rápido,tardan,"), { hoy: "2026-12-12" }).pasa, false);
  assert.equal(revisar(BUENO.replace("Bici Móvil,otra_forma", "Bici Móvil,rival"), { hoy: "2026-12-12" }).pasa, false);
});

test("competidores: menos de 3 directos no pasa", () => {
  const corto = [ENC, fila("A", "mismo_producto", 1, "servicio"), fila("B", "otra_forma", 2, "servicio"), fila("C", "por_su_cuenta", "", "")].join("\n");
  const r = revisar(corto, { hoy: "2026-12-12" });
  assert.equal(r.pasa, false);
  assert.ok(r.errores.some((e) => e.includes("directos")));
});

test("competidores: mediana con cantidad par e impar y sin mezclar unidades", () => {
  const e = estadisticas(BUENO);
  const serv = e.precios.find((g) => g.unidad_precio === "servicio");
  assert.equal(serv.mediana, 520);
  assert.equal(serv.minimo, 450);
  assert.equal(serv.maximo, 600);
  const mes = e.precios.find((g) => g.unidad_precio === "mes");
  assert.equal(mes.pocos_precios, true);
  const par = estadisticas(BUENO + "\n" + fila("Taller Tres", "mismo_producto", 700, "servicio"));
  assert.equal(par.precios.find((g) => g.unidad_precio === "servicio").mediana, 560);
  assert.deepEqual(e.sin_precio, ["Lo hace solo"]);
});

test("competidores: dato viejo se avisa según --hoy", () => {
  const viejo = BUENO.replace("Taller Dos,mismo_producto,colonia,afinación,520,servicio,oficinistas,rápido,tardan,lo_pego_la_persona,,2026-12-01",
    "Taller Dos,mismo_producto,colonia,afinación,520,servicio,oficinistas,rápido,tardan,lo_pego_la_persona,,2026-01-15");
  assert.ok(revisar(viejo, { hoy: "2026-12-12" }).avisos.some((a) => a.id === "dato_viejo"));
  assert.equal(revisar(viejo, { hoy: "2026-02-01" }).avisos.length, 0);
});

test("competidores: CLI con archivo inexistente sale 2, mapa malo 1, --help 0", () => {
  assert.equal(correr(["revisar", "/no/existe.csv"]).status, 2);
  assert.equal(correr(["--help"]).status, 0);
  assert.equal(correr(["revisar", "x.csv", "--raro"]).status, 2);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "comp-"));
  const f = path.join(dir, "c.csv");
  fs.writeFileSync(f, ENC + "\n" + fila("A", "mismo_producto", 1, "servicio"));
  assert.equal(correr(["revisar", f]).status, 1);
  fs.writeFileSync(f, BUENO);
  const out = path.join(dir, "estadisticas.json");
  assert.equal(correr(["estadisticas", f, "--salida", out]).status, 0);
  assert.ok(fs.existsSync(out));
});

test("competidores: un precio con punto o coma de miles (45.000, 1,200) no pasa y no entra a la mediana", () => {
  const conMiles = BUENO.replace("Taller Uno,mismo_producto,colonia,afinación,450,", "Taller Uno,mismo_producto,colonia,afinación,45.000,");
  const r = revisar(conMiles, { hoy: "2026-12-12" });
  assert.equal(r.pasa, false);
  const err = r.errores.find((e) => e.includes("celda precio"));
  assert.ok(err && err.includes("45000"), r.errores.join("; "));
  const conComa = BUENO.replace("Taller Dos,mismo_producto,colonia,afinación,520,", 'Taller Dos,mismo_producto,colonia,afinación,"1,200",');
  assert.ok(revisar(conComa, { hoy: "2026-12-12" }).errores.some((e) => e.includes("1200")));
  const e = estadisticas(conMiles);
  assert.equal(e.ilegibles.length, 1);
  assert.equal(e.precios.find((g) => g.unidad_precio === "servicio").pocos_precios, true);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "comp-miles-"));
  const archivo = path.join(dir, "c.csv");
  fs.writeFileSync(archivo, conMiles);
  assert.equal(correr(["estadisticas", archivo]).status, 1);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("competidores: fecha_dato con un día que no existe (2026-02-30) no pasa", () => {
  const r = revisar(BUENO.replace("Taller Uno,mismo_producto,colonia,afinación,450,servicio,oficinistas,rápido,tardan,lo_pego_la_persona,,2026-12-01", "Taller Uno,mismo_producto,colonia,afinación,450,servicio,oficinistas,rápido,tardan,lo_pego_la_persona,,2026-02-30"), { hoy: "2026-12-12" });
  assert.equal(r.pasa, false);
  assert.ok(r.errores.some((e) => e.includes("fecha_dato")));
});
