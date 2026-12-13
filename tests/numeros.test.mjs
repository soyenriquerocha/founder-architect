// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// numeros.mjs (skill cfo): cifras del ejemplo «Rueda Lista» calculadas a mano antes de confiar en el script.
//
// Cuentas a mano del ejemplo (assets/numeros.ejemplo.json):
//   precio neto 580 / 1.16 = 500 · comisión 0.04 × 580 = 23.20 · costo variable 56.80 + 40 + 23.20 = 120
//   contribución 500 − 120 = 380 (76 %) · fijos 7 000 + sueldo 12 000 = 19 000
//   equilibrio 19 000 / (380 × 24) = 2.083 por día (2.083 / 5 = 41.7 % de la capacidad)
//   utilidad del mes = ventas por día × 9 120 − 19 000, caja desde −36 000:
//   −45 880 · −51 200 · −51 960 · −48 160 · … · −5 600 · +11 880 (mes 9) … mes 18: 169 200
//   unidades en 18 meses = 60 × 24 = 1 440; 1 440 × 380 − 18 × 19 000 − 36 000 = 169 200
//   colchón de precio: 1 440 × c = 378 000 → c = 262.5 → p (1/1.16 − 0.04) = 359.3 → p = 437.07 → 24.6 %
//   colchón de ventas: 378 000 / 547 200 = 0.691 → 30.9 % · costos variables: 117.5 / 120 = 97.9 %
//   colchón de fijos: 511 200 / 18 = 28 400 → 28 400 / 19 000 − 1 = 49.5 %
//   parte estimada: (40 × 96 + 3 000) / (96 × 120 + 19 000) = 6 840 / 30 520 = 22.4 % · tope 380 × 1 × 0.5 = 190
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { calcular, validar, aplicarSi } from "../skills/cfo/scripts/numeros.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "cfo", "scripts", "numeros.mjs");
const EJEMPLO = path.join(RAIZ, "skills", "cfo", "assets", "numeros.ejemplo.json");
const base = () => JSON.parse(fs.readFileSync(EJEMPLO, "utf8"));
const cerca = (a, b, tol = 0.1) => assert.ok(Math.abs(a - b) <= tol, `${a} no está cerca de ${b}`);
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "numeros-"));
const ids = (r) => r.alertas.map((a) => a.id);

test("numeros: ejemplo Rueda Lista da las cifras calculadas a mano", () => {
  const r = calcular(base(), { hoy: "2026-12-12" });
  assert.equal(r.por_producto[0].precio_neto, 500);
  assert.equal(r.por_producto[0].costo_variable, 120);
  assert.equal(r.contribucion_ponderada, 380);
  cerca(r.por_producto[0].contribucion_pct, 0.76, 0.001);
  assert.equal(r.fijos_mes_total, 19000);
  cerca(r.equilibrio_unidades_dia, 2.08, 0.01);
  cerca(r.equilibrio_pct_capacidad, 0.417, 0.001);
  assert.deepEqual(r.meses.slice(0, 3).map((m) => m.caja_acumulada), [-45880, -51200, -51960]);
  assert.equal(r.meses[8].caja_acumulada, 11880);
  assert.equal(r.meses[17].caja_acumulada, 169200);
  assert.equal(r.caja_necesaria, 51960);
  assert.equal(r.mes_recuperacion, 9);
  assert.equal(r.utilidad_horizonte, 169200);
  cerca(r.margen_en_plan, 0.364, 0.001);
  cerca(r.colchones.precio, 0.246, 0.001);
  cerca(r.colchones.ventas, 0.309, 0.001);
  cerca(r.colchones.costos_variables, 0.979, 0.001);
  cerca(r.colchones.fijos, 0.495, 0.001);
  assert.equal(r.colchon_mas_corto, "precio");
  cerca(r.parte_estimada, 0.224, 0.001);
  assert.equal(r.tope_adquisicion, 190);
  assert.equal(r.ventas_mes_en_plan, 96);
  assert.deepEqual(r.alertas, []);
});

test("numeros: precio −30 % no recupera y deja colchón de precio en 0", () => {
  const r = calcular(aplicarSi(base(), ["precio=-30%"]));
  assert.ok(ids(r).includes("no_recupera"));
  assert.equal(r.colchones.precio, 0);
});

test("numeros: alertas de sueldo en 0, caja insuficiente y equilibrio sobre capacidad", () => {
  assert.ok(ids(calcular({ ...base(), sueldo_dueno_mes: 0 })).includes("sin_sueldo_dueno"));
  assert.ok(ids(calcular({ ...base(), caja_disponible: 50000 })).includes("caja_insuficiente"));
  assert.ok(ids(calcular({ ...base(), capacidad_dia: 2 })).includes("equilibrio_sobre_capacidad"));
});

test("numeros: dos productos con mezcla 0.7 / 0.3 ponderan la contribución", () => {
  const d = base();
  d.productos[0].mezcla = 0.7;
  // Segundo producto: 348 con IVA → neto 300; comisión 13.92; insumos 50 → contribución 236.08.
  d.productos.push({ nombre: "Ajuste de frenos", precio: 348, mezcla: 0.3, costos_variables: [{ concepto: "Pastillas", monto: 50, fuente: "cotizacion", fecha: "2026-12-10" }] });
  const r = calcular(d);
  cerca(r.contribucion_ponderada, 0.7 * 380 + 0.3 * 236.08, 0.01);
});

test("numeros: mezcla que suma 0.9 no pasa (salida 1)", () => {
  const d = base();
  d.productos[0].mezcla = 0.9;
  assert.ok(validar(d).some((e) => e.includes("mezcla")));
  const dir = tmp();
  const f = path.join(dir, "n.json");
  fs.writeFileSync(f, JSON.stringify(d));
  assert.equal(correr(["--entrada", f]).status, 1);
});

test("numeros: estacionalidad con mes_inicio multiplica las unidades del mes que toca", () => {
  const d = base();
  d.estacionalidad = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.5, 2];
  d.mes_inicio = 11;
  const r = calcular(d);
  assert.equal(r.meses[0].unidades, 12); // noviembre: 1 × 24 × 0.5
  assert.equal(r.meses[1].unidades, 72); // diciembre: 1.5 × 24 × 2
  assert.equal(r.meses[2].unidades, 48); // enero: 2 × 24 × 1
  const sin = { ...base(), estacionalidad: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], mes_inicio: null };
  assert.ok(validar(sin).some((e) => e.includes("mes_inicio")));
});

test("numeros: suscripción con cancelación 0.05, contribución 100 y adquisición 500", () => {
  const d = base();
  d.modelo = "suscripcion";
  d.comision_cobro = null;
  d.productos = [{ nombre: "Plan mensual", precio: 116, mezcla: 1, costos_variables: [] }];
  d.suscripcion = { altas_por_mes: Array(18).fill(20), cancelacion_mensual: 0.05, costo_adquisicion: 500 };
  const r = calcular(d);
  assert.equal(r.contribucion_ponderada, 100);
  assert.equal(r.suscripcion.valor_de_vida, 2000);
  assert.equal(r.suscripcion.meses_para_recuperar_cliente, 5);
  assert.equal(r.meses[0].unidades, 20);
  assert.equal(r.meses[1].unidades, 39); // 20 × 0.95 + 20
  assert.ok(!ids(r).includes("valor_de_vida_bajo"));
});

test("numeros: --si no toca el archivo y --csv trae 18 filas más encabezado", () => {
  const dir = tmp();
  const f = path.join(dir, "numeros.json");
  fs.copyFileSync(EJEMPLO, f);
  const antes = fs.readFileSync(f, "utf8");
  const out = path.join(dir, "resultado.json");
  const csv = path.join(dir, "meses.csv");
  const r = correr(["--entrada", f, "--salida", out, "--csv", csv, "--si", "precio=+8%", "--hoy", "2026-12-12"]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(fs.readFileSync(f, "utf8"), antes);
  const res = JSON.parse(fs.readFileSync(out, "utf8"));
  assert.equal(res.generado, "2026-12-12");
  assert.deepEqual(res.cambios_si, ["precio=+8%"]);
  assert.equal(fs.readFileSync(csv, "utf8").trim().split("\n").length, 19);
});

test("numeros: precios sin IVA no se dividen", () => {
  const r = calcular({ ...base(), precios_incluyen_iva: false });
  assert.equal(r.por_producto[0].precio_neto, 580);
});

test("numeros: --si costos=+35 suma por unidad y falta de sueldo no pasa", () => {
  assert.equal(calcular(aplicarSi(base(), ["costos=+35"])).contribucion_ponderada, 345);
  const d = base();
  delete d.sueldo_dueno_mes;
  assert.ok(validar(d).some((e) => e.includes("sueldo_dueno_mes")));
});

test("numeros: --help sale con 0 y una opción desconocida con 2", () => {
  const h = correr(["--help"]);
  assert.equal(h.status, 0);
  assert.match(h.stdout, /Uso:/);
  assert.equal(correr(["--nada"]).status, 2);
  assert.equal(correr(["--entrada", "/no/existe.json"]).status, 2);
});

// Suscripción: 116 con IVA → neto 100; servidor 20 → deja 80 al mes por suscriptor. Fijos 12 000 + sueldo 4 000.
// Equilibrio en suscriptores: 16 000 / 80 = 200. Activos tras 18 meses con 60 altas y 5 % de cancelación:
// 60 × (1 − 0.95^18) / 0.05 = 723.3. En ventas al día (la cuenta vieja) serían 16 000 / (80 × 24) = 8.3 > 5, que no
// significa nada cuando el cliente paga cada mes: no debe salir la alerta de capacidad.
const suscripcion = () => ({
  modelo: "suscripcion", precios_incluyen_iva: true, iva: 0.16,
  productos: [{ nombre: "Plan mensual", precio: 116, mezcla: 1, costos_variables: [{ concepto: "Servidor", monto: 20, fuente: "cotizacion", fecha: "2026-12-10" }] }],
  comision_cobro: null,
  costos_fijos_mes: [{ concepto: "Oficina", monto: 12000, fuente: "cotizacion", fecha: "2026-12-10" }],
  sueldo_dueno_mes: 4000,
  inversion_inicial: [{ concepto: "Desarrollo", monto: 20000, fuente: "cotizacion", fecha: "2026-12-10" }],
  caja_disponible: 80000, dias_operacion_mes: 24, capacidad_dia: 5, ventas_dia_por_mes: null,
  suscripcion: { altas_por_mes: Array(18).fill(60), cancelacion_mensual: 0.05, costo_adquisicion: 100 },
});

test("numeros: suscripción reporta el equilibrio en suscriptores activos, no contra capacidad_dia", () => {
  const r = calcular(suscripcion());
  assert.equal(r.equilibrio_suscriptores, 200);
  assert.equal(r.equilibrio_unidades_dia, null);
  assert.equal(r.equilibrio_pct_capacidad, null);
  cerca(r.suscripcion.activos_al_final, 723.3, 0.1);
  assert.ok(!ids(r).includes("equilibrio_sobre_capacidad"));
  assert.ok(!ids(r).includes("suscriptores_bajo_equilibrio"));
  assert.equal(r.mes_recuperacion, 8);
});

test("numeros: en suscripción ventas_mes_en_plan son las altas del mes (60), no los activos (723)", () => {
  const r = calcular(suscripcion());
  assert.equal(r.ventas_mes_en_plan, 60);
  assert.equal(r.suscripcion.altas_mes_en_plan, 60);
});

test("numeros: suscripción con pocos activos avisa suscriptores_bajo_equilibrio", () => {
  const d = suscripcion();
  d.suscripcion.altas_por_mes = Array(18).fill(10); // 10 × (1 − 0.95^18) / 0.05 = 120.6 < 200
  assert.ok(ids(calcular(d)).includes("suscriptores_bajo_equilibrio"));
});

test("numeros: «generado» usa la fecha local, no la de UTC", async () => {
  const { fechaLocal } = await import("../skills/cfo/scripts/numeros.mjs");
  // 23:30 del 12 de diciembre en hora local sigue siendo 12, aunque en UTC ya sea 13.
  assert.equal(fechaLocal(new Date(2026, 11, 12, 23, 30)), "2026-12-12");
});

test("numeros: en suscripción el tope de adquisición sale del valor de vida, no de un mes de contribución", () => {
  const d = base();
  d.modelo = "suscripcion";
  d.comision_cobro = null;
  d.productos = [{ nombre: "Plan mensual", precio: 116, mezcla: 1, costos_variables: [] }];
  d.suscripcion = { altas_por_mes: Array(18).fill(20), cancelacion_mensual: 0.05, costo_adquisicion: 500 };
  const r = calcular(d);
  // mín(valor de vida 2 000 ÷ 3, 12 meses × 100) = 666.67: la adquisición de 500 queda debajo y no prende alertas.
  assert.equal(r.tope_adquisicion, 666.67);
  assert.ok(r.suscripcion.costo_adquisicion <= r.tope_adquisicion);
  // Con cancelación muy baja el valor de vida se dispara; manda el tope de 12 meses de contribución.
  d.suscripcion.cancelacion_mensual = 0.01;
  assert.equal(calcular(d).tope_adquisicion, 1200);
});

test("numeros: si ya no cierra, no hay colchón más corto (no sale «precio» por empate)", () => {
  for (const cambio of ["precio=100", "ventas=-100%"]) {
    const r = calcular(aplicarSi(base(), [cambio]));
    assert.ok(Object.values(r.colchones).every((v) => v === 0), cambio);
    assert.equal(r.colchon_mas_corto, null, cambio);
    assert.equal(r.nota_colchones, "ya no cierra: no hay colchón que medir", cambio);
  }
  const ok = calcular(base());
  assert.equal(ok.colchon_mas_corto, "precio");
  assert.equal(ok.nota_colchones, null);
});

test("numeros: un plan de 9 ventas al día con capacidad 5 avisa plan_sobre_capacidad y lo deja en resultado.json", () => {
  const d = base();
  d.ventas_dia_por_mes = d.ventas_dia_por_mes.map(() => 9);
  const r = calcular(d);
  assert.ok(ids(r).includes("plan_sobre_capacidad"));
  assert.equal(r.ventas_dia_max_en_plan, 9);
  assert.equal(r.dias_operacion_mes, 24);
  assert.equal(calcular(base()).ventas_dia_max_en_plan, 4);
  assert.ok(!ids(calcular(base())).includes("plan_sobre_capacidad"));
});

test("numeros: --si precio=45.000 sale con 2 y sugiere 45000 (no lo lee como 45); --si muestra el precio que usó", () => {
  for (const [v, sug] of [["precio=45.000", "45000"], ["precio=1,200", "1200"], ["costos=+1.200,50", "+1200.50"]]) {
    const r = correr(["--entrada", EJEMPLO, "--si", v]);
    assert.equal(r.status, 2, v + r.stdout + r.stderr);
    assert.ok(r.stderr.includes(`sin separador: ${sug}`), r.stderr);
  }
  const ok = correr(["--entrada", EJEMPLO, "--si", "precio=-7%"]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /Con --si precio=-7%: precio Afinación a domicilio .*539\.40/);
  const dec = correr(["--entrada", EJEMPLO, "--si", "precio=539.5", "--json"]);
  assert.equal(JSON.parse(dec.stdout).precios_con_si[0].precio, 539.5);
});

test("numeros: un costo con fecha de hace más de 180 días avisa costo_viejo", () => {
  const d = base();
  d.costos_fijos_mes[1].fecha = "2024-01-01";
  const r = calcular(d, { hoy: "2026-12-12" });
  assert.ok(ids(r).includes("costo_viejo"));
  assert.match(r.alertas.find((a) => a.id === "costo_viejo").texto, /Seguro \(2024-01-01\)/);
  assert.ok(!ids(calcular(base(), { hoy: "2026-12-12" })).includes("costo_viejo"));
});
