// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// veredicto.mjs (skill plan-de-negocio). Fixture «Rueda Lista» (cifras de la skill cfo, calculadas a mano):
// contribución 380, equilibrio 2.08 al día con capacidad 5, recupera en el mes 9, caja necesaria 51 960 contra 60 000
// disponibles (1.10 × 51 960 = 57 156), colchón más chico 24.6 % (precio), 22.4 % estimado, 96 ventas al mes en plan.
// Panel: 18 de 56 compran; alcance 2 400 → tasa necesaria 96 / 2 400 = 4.0 %.
// Wilson 95 %: 0 de 20 → techo 3.8416 / 23.8416 = 16.1 %; 16 de 140 → [7.2 %, 17.8 %]; 1 de 200 → techo ≈ 2.8 %.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { decidir, wilson, factorDeAprendizajes, FRASES } from "../skills/plan-de-negocio/scripts/veredicto.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "plan-de-negocio", "scripts", "veredicto.mjs");

const resultado = () => ({
  moneda: "MXN", horizonte_meses: 18, generado: "2026-12-12",
  por_producto: [{ nombre: "Afinación a domicilio", precio_neto: 500, costo_variable: 120, contribucion: 380, contribucion_pct: 0.76 }],
  contribucion_ponderada: 380, fijos_mes_total: 19000,
  equilibrio_unidades_dia: 2.08, equilibrio_pct_capacidad: 0.417,
  caja_minima: -51960, caja_necesaria: 51960, caja_disponible: 60000,
  mes_recuperacion: 9, utilidad_horizonte: 169200, margen_en_plan: 0.364,
  colchones: { precio: 0.246, ventas: 0.309, costos_variables: 0.979, fijos: 0.495 },
  colchon_mas_corto: "precio", parte_estimada: 0.224,
  tope_adquisicion: 190, ventas_mes_en_plan: 96, capacidad_dia: 5, sueldo_dueno_mes: 12000,
  alertas: [], suscripcion: null,
});
const resumen = (compran = 18, n = 56) => ({
  tipo_evidencia: "simulada", n_pedidos: 64, n_validos: n, sin_respuesta: 64 - n, controles: 8,
  compran, tibios: 10, no_compran: n - compran - 10,
  tasa: compran / n, intervalo: wilson(compran, n), factor_calibracion: null, tasa_calibrada: null,
  complacencia: { controles: 8, compraron_control: 0, alerta: false },
});
const presupuesto = (alcance = 2400) => ({ presupuesto_mes: 3000, alcance_mes: alcance, canales: [] });
const completo = () => ({ resultado: resultado(), resumen: resumen(), presupuesto: presupuesto() });
const rev = (v, id) => v.revisiones.find((r) => r.id === id);

test("veredicto: todo completo → «Los números cierran», solo_simulado y tasa necesaria 4.0 %", () => {
  const v = decidir(completo());
  assert.equal(v.veredicto, "cierran");
  assert.equal(v.frase, "Los números cierran");
  assert.equal(v.tasa_necesaria, 0.04);
  assert.equal(v.evidencia_demanda, "simulada");
  assert.ok(v.alertas.some((a) => a.id === "solo_simulado"));
  assert.equal(v.revisiones.length, 7);
});

test("veredicto: caja disponible de 50 000 → «Así no cierran» por caja (50 000 < 57 156)", () => {
  const d = completo();
  d.resultado.caja_disponible = 50000;
  const v = decidir(d);
  assert.equal(v.veredicto, "asi_no_cierran");
  assert.equal(rev(v, "caja").estado, "no_pasa");
  assert.equal(rev(v, "caja").limite, 57156);
});

test("veredicto: sin capacidad_dia, sin panel ni prueba, o sin alcance → «Faltan datos»", () => {
  const a = completo();
  delete a.resultado.capacidad_dia;
  assert.equal(decidir(a).veredicto, "faltan_datos");
  const b = completo();
  b.resumen = null;
  const vb = decidir(b);
  assert.equal(vb.veredicto, "faltan_datos");
  assert.ok(vb.faltan.some((f) => f.id === "demanda"));
  const c = completo();
  c.presupuesto = { presupuesto_mes: 3000, alcance_mes: null };
  const vc = decidir(c);
  assert.equal(vc.frase, "Faltan datos");
  assert.equal(vc.faltan.find((f) => f.id === "alcance_mes").skill, "marketing");
});

test("veredicto: panel de 0 de 20 (techo 16.1 %) con alcance 300 (32 %) → «Así no cierran» por demanda", () => {
  assert.ok(Math.abs(wilson(0, 20)[1] - 0.161) < 0.001);
  const d = completo();
  d.resumen = { ...resumen(0, 20), n_pedidos: 20, sin_respuesta: 0 };
  d.presupuesto = presupuesto(300);
  const v = decidir(d);
  assert.equal(v.tasa_necesaria, 0.32);
  assert.equal(v.veredicto, "asi_no_cierran");
  assert.equal(rev(v, "demanda").estado, "no_pasa");
});

test("veredicto: un panel donde nadie compra nunca aprueba la demanda (0 de 64 y 0 de 24, alcance 2 400 → 4.0 %)", () => {
  // Con 0 de 64 el extremo alto de Wilson es 5.7 % y con 0 de 24, 13.8 %: los dos «tocan» el 4 %, pero cero no es señal.
  for (const n of [64, 24]) {
    const d = completo();
    d.resumen = { ...resumen(0, n), n_pedidos: n, sin_respuesta: 0, tibios: 0, no_compran: n };
    const v = decidir(d);
    assert.ok(wilson(0, n)[1] > v.tasa_necesaria, `${n}: el techo de Wilson sí llegaba`);
    assert.equal(rev(v, "demanda").estado, "no_pasa", `0 de ${n}`);
    assert.equal(v.veredicto, "asi_no_cierran", `0 de ${n}`);
    assert.ok(!v.alertas.some((a) => a.id === "solo_simulado"));
  }
});

test("veredicto: el panel se compara por su tasa puntual (ya es un techo), no por el extremo alto de Wilson", () => {
  // 2 de 64 = 3.1 % < 4 %, aunque Wilson llegue a 10.7 % → no pasa. 3 de 64 = 4.7 % ≥ 4 % → pasa.
  const d = completo();
  d.resumen = { ...resumen(2, 64), n_pedidos: 64, sin_respuesta: 0, tibios: 10 };
  const v = decidir(d);
  assert.ok(wilson(2, 64)[1] > 0.04);
  assert.equal(rev(v, "demanda").estado, "no_pasa");
  assert.equal(rev(v, "demanda").valor, 0.0313);
  d.resumen = { ...resumen(3, 64), n_pedidos: 64, sin_respuesta: 0, tibios: 10 };
  const w = decidir(d);
  assert.equal(rev(w, "demanda").estado, "pasa");
  assert.equal(w.veredicto, "cierran");
});

test("veredicto: prueba real 16 de 140 pasa con evidencia real; 1 de 200 no pasa", () => {
  const d = completo();
  d.resumen = null;
  d.prueba = { tipo: "preventa", linea_de_exito: { vieron: 100, compraron: 8 }, resultado: { fecha: "2027-01-12", vieron: 140, compraron: 16, fuente: "lo pegó Ana" } };
  const v = decidir(d);
  assert.equal(rev(v, "demanda").estado, "pasa");
  assert.equal(v.evidencia_demanda, "real");
  assert.equal(v.veredicto, "cierran");
  d.prueba.resultado = { fecha: "2027-01-12", vieron: 200, compraron: 1 };
  const w = decidir(d);
  assert.equal(rev(w, "demanda").estado, "no_pasa");
  assert.equal(w.veredicto, "asi_no_cierran");
});

test("veredicto: un panel complaciente no cuenta → «Faltan datos»", () => {
  const d = completo();
  d.resumen.complacencia = { controles: 8, compraron_control: 6, alerta: true };
  assert.equal(decidir(d).veredicto, "faltan_datos");
});

test("veredicto: el factor de calibración baja el techo del panel", () => {
  assert.equal(factorDeAprendizajes("- Formato: …\n- [2027-01-12] calibración · panel 38 % · real 11 % · factor 0.30\n- [2027-02-12] calibración · factor 0.5\n- [2027-03-12] calibración · factor 0.2"), 0.3);
  const d = completo();
  d.factorAprendizajes = 0.05; // techo ≈ 45 % × 0.05 ≈ 2.3 % < 4 %
  assert.equal(decidir(d).veredicto, "asi_no_cierran");
});

test("veredicto: sueldo 0 se acepta con alerta; sin sueldo explícito faltan datos", () => {
  const d = completo();
  d.resultado.sueldo_dueno_mes = 0;
  assert.ok(decidir(d).alertas.some((a) => a.id === "sin_sueldo_dueno"));
  delete d.resultado.sueldo_dueno_mes;
  assert.equal(decidir(d).veredicto, "faltan_datos");
});

function proyecto({ conPanel = true } = {}) {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), "veredicto-"));
  const poner = (carpeta, archivos) => {
    const dir = path.join(p, "trabajo", carpeta);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "recibo.md"), `# Recibo\nFecha: ${carpeta.slice(0, 10)} · Estado: aprobado (${carpeta.slice(0, 10)})\n`);
    for (const [n, d] of Object.entries(archivos)) fs.writeFileSync(path.join(dir, n), JSON.stringify(d));
  };
  poner("2026-12-10-cfo", { "resultado.json": resultado() });
  if (conPanel) poner("2026-12-08-panel", { "resumen.json": resumen() });
  poner("2026-12-11-marketing", { "presupuesto.json": presupuesto() });
  return p;
}

test("veredicto (CLI): con todo sale 0 y la frase es una de las tres, sin palabras prohibidas", () => {
  const p = proyecto();
  const salida = path.join(p, "trabajo", "2026-12-12-plan", "veredicto.json");
  const r = spawnSync(process.execPath, [SCRIPT, "--trabajo", path.join(p, "trabajo"), "--salida", salida], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const primera = r.stdout.split("\n")[0];
  assert.match(primera, /^(Los números cierran|Así no cierran|Faltan datos)\.$/);
  assert.doesNotMatch(r.stdout, /rentable|ganarás|garantiz/i);
  const v = JSON.parse(fs.readFileSync(salida, "utf8"));
  assert.ok(Object.values(FRASES).includes(v.frase));
  assert.ok(v.fuentes.resultado.endsWith("resultado.json"));
});

test("veredicto (CLI): sin panel sale 1 con «Faltan datos»; opción desconocida sale 2", () => {
  const p = proyecto({ conPanel: false });
  const r = spawnSync(process.execPath, [SCRIPT, "--trabajo", path.join(p, "trabajo")], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^Faltan datos\./);
  assert.doesNotMatch(r.stdout, /rentable|ganarás|garantiz/i);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--trabajo", path.join(p, "trabajo"), "--optimista"], { encoding: "utf8" }).status, 2);
});

// Suscripción (cifras de numeros.test.mjs): equilibrio 200 suscriptores, 723 activos al final, 60 altas al mes.
// Con alcance 2 400 la tasa necesaria es 60 / 2 400 = 2.5 % (no 723 / 2 400 = 30 %).
const resultadoSusc = () => ({
  ...resultado(),
  modelo: "suscripcion",
  contribucion_ponderada: 80, fijos_mes_total: 16000,
  equilibrio_unidades_dia: null, equilibrio_pct_capacidad: null, equilibrio_suscriptores: 200,
  caja_necesaria: 40148, caja_disponible: 80000, mes_recuperacion: 8,
  colchones: { precio: 0.408, ventas: 0.51, costos_variables: 2.04, fijos: 1.113 },
  parte_estimada: 0, ventas_mes_en_plan: 60, capacidad_dia: 5,
  suscripcion: { activos_al_final: 723.34, contribucion_mensual: 80, valor_de_vida: 1600, costo_adquisicion: 100, meses_para_recuperar_cliente: 1.25, equilibrio_suscriptores: 200, altas_mes_en_plan: 60 },
});

test("veredicto: suscripción sana → cierra; equilibrio en suscriptores y tasa con las altas", () => {
  const v = decidir({ resultado: resultadoSusc(), resumen: resumen(), presupuesto: presupuesto() });
  assert.equal(v.veredicto, "cierran");
  assert.equal(rev(v, "equilibrio").estado, "pasa");
  assert.equal(rev(v, "equilibrio").valor, 200);
  assert.equal(v.tasa_necesaria, 0.025);
});

test("veredicto: suscripción con menos activos que el equilibrio → «Así no cierran» por equilibrio", () => {
  const r = resultadoSusc();
  r.suscripcion.activos_al_final = 150;
  const v = decidir({ resultado: r, resumen: resumen(), presupuesto: presupuesto() });
  assert.equal(v.veredicto, "asi_no_cierran");
  assert.equal(rev(v, "equilibrio").estado, "no_pasa");
});

test("veredicto: prueba real imposible (20 de 10, negativos, decimales) → «Faltan datos», nunca cierra", () => {
  for (const malo of [{ vieron: 10, compraron: 20 }, { vieron: 10, compraron: -1 }, { vieron: 10.5, compraron: 2 }, { vieron: 0, compraron: 0 }]) {
    const v = decidir({ ...completo(), prueba: { resultado: malo } });
    assert.equal(v.veredicto, "faltan_datos", JSON.stringify(malo));
    assert.ok(v.faltan.some((f) => f.id === "demanda"));
  }
});

test("veredicto: una prueba real que vieron menos de 30 personas no cuenta (0 de 1, 0 de 5, 1 de 10, 3 de 29): vuelve al panel con alerta; sin panel, «Faltan datos»", () => {
  for (const [vieron, compraron] of [[1, 0], [5, 0], [10, 1], [10, 3], [29, 3]]) {
    const d = completo();
    d.prueba = { tipo: "preventa", resultado: { fecha: "2027-01-12", vieron, compraron, fuente: "prueba" } };
    const v = decidir(d);
    assert.equal(v.veredicto, "cierran", `${compraron} de ${vieron}`);
    assert.equal(v.evidencia_demanda, "simulada", `${compraron} de ${vieron}`);
    assert.ok(v.alertas.some((a) => a.id === "prueba_chica" && a.texto.includes("al menos 30")), `${compraron} de ${vieron}`);
    d.resumen = null;
    const w = decidir(d);
    assert.equal(w.veredicto, "faltan_datos", `${compraron} de ${vieron} sin panel`);
    assert.ok(w.faltan.some((f) => f.id === "demanda" && f.texto.includes("al menos 30")), `${compraron} de ${vieron}`);
  }
});

test("veredicto: una prueba real floja (1 de 100, 2 de 100, 1 de 30) con el plan pidiendo 4 % → «Así no cierran»", () => {
  for (const [vieron, compraron] of [[100, 1], [100, 2], [30, 1]]) {
    const d = completo();
    d.resumen = null;
    d.prueba = { tipo: "preventa", linea_de_exito: { vieron: 100, compraron: 4 }, resultado: { fecha: "2027-01-12", vieron, compraron, fuente: "prueba" } };
    const v = decidir(d);
    assert.equal(rev(v, "demanda").estado, "no_pasa", `${compraron} de ${vieron}`);
    assert.equal(v.veredicto, "asi_no_cierran", `${compraron} de ${vieron}`);
  }
});

test("veredicto: la prueba real alcanza el plan pero no la línea de éxito escrita antes → «Así no cierran»; sin línea, alerta", () => {
  const d = completo();
  d.resumen = null;
  // 6 de 120 = 5 %: pasa el 4 % del plan, pero la línea pactada era 8 de 100.
  d.prueba = { tipo: "preventa", linea_de_exito: { vieron: 100, compraron: 8 }, resultado: { fecha: "2027-01-12", vieron: 120, compraron: 6, fuente: "prueba" } };
  const v = decidir(d);
  assert.equal(rev(v, "demanda").estado, "no_pasa");
  assert.ok(rev(v, "demanda").texto.includes("línea de éxito"));
  assert.equal(v.veredicto, "asi_no_cierran");
  delete d.prueba.linea_de_exito;
  const w = decidir(d);
  assert.equal(rev(w, "demanda").estado, "pasa");
  assert.ok(w.alertas.some((a) => a.id === "sin_linea_de_exito"));
});

test("veredicto: sin colchones o sin parte_estimada no se saltan revisiones → «Faltan datos»", () => {
  const a = completo();
  delete a.resultado.colchones;
  const va = decidir(a);
  assert.equal(va.veredicto, "faltan_datos");
  assert.ok(va.faltan.some((f) => f.id === "colchones"));
  const b = completo();
  delete b.resultado.parte_estimada;
  const vb = decidir(b);
  assert.equal(vb.veredicto, "faltan_datos");
  assert.ok(vb.faltan.some((f) => f.id === "parte_estimada"));
});

test("veredicto: 0 compras en una prueba real grande nunca aprueba la demanda (0 de 60, aunque Wilson llegue a 6 %)", () => {
  const d = completo();
  d.presupuesto = presupuesto(4800); // tasa necesaria 96 / 4 800 = 2 %, debajo del techo de Wilson para 0 de 60
  d.prueba = { tipo: "preventa", resultado: { fecha: "2027-01-12", vieron: 60, compraron: 0, fuente: "prueba" } };
  const v = decidir(d);
  assert.ok(wilson(0, 60)[1] > 0.02);
  assert.equal(rev(v, "demanda").estado, "no_pasa");
  assert.equal(v.veredicto, "asi_no_cierran");
});

test("veredicto: por línea de comandos, 0 de 1 sale con 1 («Faltan datos»), nunca con 0", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "veredicto-"));
  const esc = (n, o) => { fs.writeFileSync(path.join(dir, n), JSON.stringify(o)); return path.join(dir, n); };
  const r = spawnSync(process.execPath, [SCRIPT, "--resultado", esc("r.json", resultado()), "--presupuesto", esc("m.json", presupuesto()),
    "--prueba", esc("p.json", { tipo: "preventa", resultado: { fecha: "2027-01-12", vieron: 1, compraron: 0 } })], { encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /^Faltan datos\./);
});

test("veredicto: un plan que pide 9 ventas al día con capacidad 5 nunca da «Los números cierran» (aunque caja, recuperación y demanda pasen)", () => {
  const d = completo();
  d.resultado.alertas = [{ id: "plan_sobre_capacidad", texto: "Tu plan pide hasta 9 servicios al día y solo puedes atender 5." }];
  d.resultado.dias_operacion_mes = 24;
  d.resultado.ventas_dia_max_en_plan = 9;
  d.resultado.ventas_mes_en_plan = 216;
  d.resultado.mes_recuperacion = 1;
  d.presupuesto = presupuesto(20000);
  d.prueba = { tipo: "preventa", resultado: { fecha: "2027-01-12", vieron: 100, compraron: 10 }, linea_de_exito: { vieron: 100, compraron: 5 } };
  const v = decidir(d);
  assert.equal(rev(v, "equilibrio").estado, "no_pasa");
  assert.equal(rev(v, "equilibrio").plan_sobre_capacidad, true);
  assert.match(rev(v, "equilibrio").texto, /hasta 9 ventas al día y solo atiendes 5/);
  assert.equal(v.veredicto, "asi_no_cierran");
});

test("veredicto: sin la alerta en resultado.json, también se ve el plan sobre capacidad por las ventas al día del plan", () => {
  const d = completo();
  d.resultado.dias_operacion_mes = 24;
  d.resultado.ventas_mes_en_plan = 216; // 216 / 24 = 9 al día, con capacidad 5
  d.resultado.meses = [{ mes: 1, unidades: 216 }];
  const v = decidir(d);
  assert.equal(rev(v, "equilibrio").estado, "no_pasa");
  assert.equal(rev(v, "equilibrio").ventas_dia_plan, 9);
  assert.equal(v.veredicto, "asi_no_cierran");
});

test("veredicto: por línea de comandos, el ejemplo de cfo con 9 ventas al día sale con 1 («Así no cierran»)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "veredicto-cap-"));
  const ej = JSON.parse(fs.readFileSync(path.join(RAIZ, "skills", "cfo", "assets", "numeros.ejemplo.json"), "utf8"));
  ej.ventas_dia_por_mes = ej.ventas_dia_por_mes.map(() => 9);
  const ent = path.join(dir, "n.json");
  const res = path.join(dir, "r.json");
  fs.writeFileSync(ent, JSON.stringify(ej));
  const n = spawnSync(process.execPath, [path.join(RAIZ, "skills", "cfo", "scripts", "numeros.mjs"), "--entrada", ent, "--salida", res], { encoding: "utf8" });
  assert.equal(n.status, 0, n.stdout + n.stderr);
  const esc = (nom, o) => { fs.writeFileSync(path.join(dir, nom), JSON.stringify(o)); return path.join(dir, nom); };
  const r = spawnSync(process.execPath, [SCRIPT, "--resultado", res, "--presupuesto", esc("m.json", presupuesto(20000)),
    "--prueba", esc("p.json", { tipo: "preventa", resultado: { vieron: 100, compraron: 10 }, linea_de_exito: { vieron: 100, compraron: 5 } })], { encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /^Así no cierran\./);
  assert.match(r.stdout, /No pasa · equilibrio:/);
});
