// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// presupuesto.mjs (skill marketing). Cifras de control a mano: 3 000 al mes en 0.6 / 0.3 / 0.1 → 1 800, 900, 300;
// 1 800 / 150 = 12 clientes; 96 ventas en plan / 2 400 de alcance = 4.0 %.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { calcular, tasaNecesariaDe } from "../skills/marketing/scripts/presupuesto.mjs";
import { decidir as veredicto, tasaNecesariaDe as tasaDelVeredicto } from "../skills/plan-de-negocio/scripts/veredicto.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "marketing", "scripts", "presupuesto.mjs");
const RESULTADO = { tope_adquisicion: 190, ventas_mes_en_plan: 96 };
const base = () => ({
  presupuesto_mes: 3000,
  alcance_mes: 2400,
  alcance_fuente: "estimado",
  canales: [
    { nombre: "volantes en oficinas", parte: 0.6, costo_por_cliente: 150, fuente: "estimado" },
    { nombre: "grupos de ciclistas", parte: 0.3, costo_por_cliente: 100, fuente: "estimado" },
    { nombre: "recomendados", parte: 0.1, costo_por_cliente: null, fuente: "estimado" },
  ],
});

test("presupuesto: reparte 3 000 en 1 800, 900 y 300 y calcula 12 clientes", () => {
  const r = calcular(base(), RESULTADO);
  assert.equal(r.pasa, true);
  assert.deepEqual(r.canales.map((c) => c.monto), [1800, 900, 300]);
  assert.equal(r.canales[0].clientes_esperados, 12);
  assert.equal(r.canales[2].clientes_esperados, null);
});

test("presupuesto: tasa necesaria 4.0 % con alcance 2 400 y 96 ventas en plan", () => {
  assert.equal(calcular(base(), RESULTADO).tasa_necesaria, 0.04);
});

test("presupuesto: un cliente de 250 contra un tope de 190 es canal_caro", () => {
  const p = base();
  p.canales[1].costo_por_cliente = 250;
  const ids = calcular(p, RESULTADO).avisos.map((a) => a.id);
  assert.ok(ids.includes("canal_caro"));
});

test("presupuesto: 0.7 en un canal es una_sola_canasta (0.6 no)", () => {
  assert.ok(!calcular(base(), RESULTADO).avisos.some((a) => a.id === "una_sola_canasta"));
  const p = base();
  p.canales[0].parte = 0.7;
  p.canales[1].parte = 0.2;
  assert.ok(calcular(p, RESULTADO).avisos.some((a) => a.id === "una_sola_canasta"));
});

test("presupuesto: todo_estimado y falta_alcance se avisan", () => {
  const p = base();
  p.alcance_mes = null;
  const r = calcular(p, RESULTADO);
  const ids = r.avisos.map((a) => a.id);
  assert.ok(ids.includes("todo_estimado"));
  assert.ok(ids.includes("falta_alcance"));
  assert.equal(r.tasa_necesaria, null);
});

test("presupuesto: partes que suman 0.9, montos negativos o presupuesto 0 con canales pagados no pasan", () => {
  const a = base();
  a.canales[2].parte = 0;
  assert.equal(calcular(a, RESULTADO).pasa, false);
  const b = base();
  b.canales[0].costo_por_cliente = -5;
  assert.equal(calcular(b, RESULTADO).pasa, false);
  const c = base();
  c.presupuesto_mes = 0;
  assert.equal(calcular(c, RESULTADO).pasa, false);
});

test("presupuesto (CLI): 0 con un reparto válido, 1 si no suma, 2 sin --presupuesto", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "presupuesto-"));
  const pres = path.join(dir, "presupuesto.json");
  const res = path.join(dir, "resultado.json");
  fs.writeFileSync(pres, JSON.stringify(base()));
  fs.writeFileSync(res, JSON.stringify(RESULTADO));
  const salida = path.join(dir, "presupuesto-resultado.json");
  const ok = spawnSync(process.execPath, [SCRIPT, "--presupuesto", pres, "--resultado", res, "--salida", salida], { encoding: "utf8" });
  assert.equal(ok.status, 0);
  assert.equal(JSON.parse(fs.readFileSync(salida, "utf8")).clientes_esperados_total, 21);
  const malo = base();
  malo.canales[2].parte = 0;
  fs.writeFileSync(pres, JSON.stringify(malo));
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--presupuesto", pres], { encoding: "utf8" }).status, 1);
  assert.equal(spawnSync(process.execPath, [SCRIPT], { encoding: "utf8" }).status, 2);
});

test("presupuesto: con recompra (6 compras en 3 meses) la tasa es la misma que da el veredicto", () => {
  assert.equal(tasaNecesariaDe.toString(), tasaDelVeredicto.toString(), "la fórmula de presupuesto.mjs y veredicto.mjs debe ser la misma");
  // 96 / (2 400 × 6 / 3) = 2.0 %
  const conNumeros = calcular(base(), RESULTADO, { compras_por_cliente_3_meses: 6 });
  assert.equal(conNumeros.tasa_necesaria, 0.02);
  const conResultado = calcular(base(), { ...RESULTADO, compras_por_cliente_3_meses: 6 });
  assert.equal(conResultado.tasa_necesaria, 0.02);
  const r = {
    por_producto: [{ nombre: "x", contribucion: 380 }], caja_necesaria: 1000, caja_disponible: 5000, ventas_mes_en_plan: 96,
    mes_recuperacion: 3, equilibrio_unidades_dia: 1, capacidad_dia: 5, sueldo_dueno_mes: 1, colchones: { precio: 0.5 }, parte_estimada: 0.1,
    compras_por_cliente_3_meses: 6,
  };
  const v = veredicto({ resultado: r, presupuesto: { alcance_mes: 2400 } });
  assert.equal(v.tasa_necesaria, conResultado.tasa_necesaria);
  // En suscripción la recompra no aplica.
  assert.equal(calcular(base(), { ...RESULTADO, modelo: "suscripcion", compras_por_cliente_3_meses: 6 }).tasa_necesaria, 0.04);
});
