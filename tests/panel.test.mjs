// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// panel.mjs (skill panel-compradores): cuotas exactas, semilla, controles, revisión, resumen, comparación,
// calibración y costo.
//
// Cuotas a mano con assets/cliente.ejemplo.json (pesos de celda × 10 000):
//   estudiantes 1500 · 750 · 250 · oficinistas 1750 · 2250 · 1000 · ciclistas 375 · 1000 · 1125
//   N = 20: pisos 3,1,0 · 3,4,2 · 0,2,2 = 17; faltan 3: ciclistas-alta (.75), y entre los empates de .5 ganan los
//   declarados primero (estudiantes-media, estudiantes-baja) → 3,2,1 · 3,4,2 · 1,2,2.
//   N = 64: pisos 9,4,1 · 11,14,6 · 2,6,7 = 60; faltan 4: est-media (.8), est-alta (.6), est-baja (.6) y, entre
//   cuatro empates de .4, oficinistas-media → 10,5,2 · 11,15,6 · 2,6,7.
// Wilson a mano: 18 de 56 → p .3214, centro .3329, medio .1189 → [.214, .452].
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { cuotasCeldas, wilson, pruebaSignos, resumir, revisar, costo, leerAprendizajes, calibrar, N_RAPIDO } from "../skills/panel-compradores/scripts/panel.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILL = path.join(RAIZ, "skills", "panel-compradores");
const SCRIPT = path.join(SKILL, "scripts", "panel.mjs");
const CLIENTE = path.join(SKILL, "assets", "cliente.ejemplo.json");
const OFERTA = path.join(SKILL, "assets", "oferta.ejemplo.md");
const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
const tmp = (p = "panel-") => fs.mkdtempSync(path.join(os.tmpdir(), p));
const cliente = () => JSON.parse(fs.readFileSync(CLIENTE, "utf8"));
const r1 = (x) => Math.round(x * 1000) / 10;

function carpetaLista() {
  const dir = tmp();
  fs.copyFileSync(CLIENTE, path.join(dir, "cliente.json"));
  fs.copyFileSync(OFERTA, path.join(dir, "oferta.md"));
  return dir;
}

// Panel hecho a mano para probar el resumen sin repartir: n compradores y c controles.
function panelFalso({ n, c = 0, segmento = () => "oficinistas", pareado = null }) {
  const dir = tmp("resumen-");
  const oferta = "Precio: 100\n\nAlgo por [PRECIO].\n";
  fs.writeFileSync(path.join(dir, "oferta.md"), oferta);
  const personas = [];
  for (let i = 1; i <= n + c; i++) {
    const id = `C${String(i).padStart(3, "0")}`;
    personas.push({ id, control: i > n, segmento: segmento(i), sensibilidad: "media", intensidad: "a_veces", alternativa: "nada", edad: 30, ingreso: 20000, ola: 1 });
  }
  const panel = { semilla: 1, n, n_control: c, oferta_hash: crypto.createHash("sha256").update(oferta).digest("hex"), pareado_con: pareado, personas };
  fs.writeFileSync(path.join(dir, "panel.json"), JSON.stringify(panel));
  fs.mkdirSync(path.join(dir, "respuestas"));
  return dir;
}
const respuesta = (id, decision, extra = {}) => ({
  id, decision,
  motivo: decision === "compro" ? "resuelve_mi_problema" : "muy_caro",
  en_sus_palabras: `Respuesta número ${id} con su propio texto distinto.`,
  freno_principal: "", cambiaria_si: decision === "compro" ? "" : "que costara menos",
  veces_en_3_meses: decision === "compro" ? 1 : 0, ...extra,
});
const responder = (dir, id, decision, extra) => fs.writeFileSync(path.join(dir, "respuestas", `${id}.json`), JSON.stringify(respuesta(id, decision, extra)));
const cid = (i) => `C${String(i).padStart(3, "0")}`;

test("panel: cuotas exactas por celda para N = 20 y N = 64", () => {
  const filas = (n) => cuotasCeldas(cliente(), n).map((c) => c.n);
  assert.deepEqual(filas(20), [3, 2, 1, 3, 4, 2, 1, 2, 2]);
  assert.deepEqual(filas(64), [10, 5, 2, 11, 15, 6, 2, 6, 7]);
});

test("panel: misma semilla → mismas fichas byte a byte; otra semilla → distintas", () => {
  const dir = carpetaLista();
  assert.equal(correr(["repartir", "--carpeta", dir, "--rapido", "--semilla", "11"]).status, 0);
  const leer = () => fs.readdirSync(path.join(dir, "fichas")).sort().map((f) => fs.readFileSync(path.join(dir, "fichas", f), "utf8")).join("\n");
  const a = leer();
  assert.equal(correr(["repartir", "--carpeta", dir, "--rapido", "--semilla", "11"]).status, 0);
  assert.equal(leer(), a);
  assert.equal(correr(["repartir", "--carpeta", dir, "--rapido", "--semilla", "12"]).status, 0);
  assert.notEqual(leer(), a);
});

test("panel: controles = ceil(N/8), precio triple, a lo más uno por ola, sin nombres", () => {
  const dir = carpetaLista();
  assert.equal(correr(["repartir", "--carpeta", dir, "--n", "64", "--semilla", "3"]).status, 0);
  const p = JSON.parse(fs.readFileSync(path.join(dir, "panel.json"), "utf8"));
  const ctrl = p.personas.filter((x) => x.control);
  assert.equal(ctrl.length, 8);
  assert.equal(p.personas.length, 72);
  assert.equal(new Set(ctrl.map((x) => x.ola)).size, ctrl.length);
  assert.ok(Math.max(...p.personas.map((x) => x.ola)) === 9);
  const fichaCtrl = fs.readFileSync(path.join(dir, "fichas", `${ctrl[0].id}.md`), "utf8");
  assert.match(fichaCtrl, /1,740/);
  for (const f of fs.readdirSync(path.join(dir, "fichas"))) assert.doesNotMatch(fs.readFileSync(path.join(dir, "fichas", f), "utf8"), /Te llamas|nombre:/i);
  const normal = p.personas.find((x) => !x.control);
  assert.match(fs.readFileSync(path.join(dir, "fichas", `${normal.id}.md`), "utf8"), /\$580\b/);
});

test("panel: oferta sin [PRECIO] o sin «Precio:» no pasa", () => {
  const dir = carpetaLista();
  fs.writeFileSync(path.join(dir, "oferta.md"), "Precio: 580\n\nSin marcador.\n");
  assert.equal(correr(["repartir", "--carpeta", dir, "--rapido"]).status, 1);
  fs.writeFileSync(path.join(dir, "oferta.md"), "Algo por [PRECIO].\n");
  assert.equal(correr(["repartir", "--carpeta", dir, "--rapido"]).status, 1);
});

test("panel: revisar marca id distinto, motivo cruzado, texto corto; --limpiar mueve y no borra", () => {
  const dir = panelFalso({ n: 4 });
  responder(dir, "C001", "compro");
  fs.writeFileSync(path.join(dir, "respuestas", "C002.json"), JSON.stringify(respuesta("C009", "compro")));
  fs.writeFileSync(path.join(dir, "respuestas", "C003.json"), JSON.stringify({ ...respuesta("C003", "no_compro"), motivo: "buen_precio" }));
  fs.writeFileSync(path.join(dir, "respuestas", "C004.json"), JSON.stringify({ ...respuesta("C004", "no_compro"), en_sus_palabras: "corto" }));
  const r = revisar(dir);
  assert.deepEqual(r.listos, ["C001"]);
  assert.deepEqual(r.invalidos.map((x) => x.id), ["C002", "C003", "C004"]);
  assert.equal(correr(["revisar", "--carpeta", dir, "--limpiar"]).status, 1);
  assert.ok(fs.existsSync(path.join(dir, "respuestas", "_invalidas", "C002.json")));
  assert.ok(!fs.existsSync(path.join(dir, "respuestas", "C002.json")));
});

test("panel: Wilson con los casos calculados a mano", () => {
  const w = (k, n) => wilson(k, n).map(r1);
  assert.deepEqual(w(18, 56), [21.4, 45.2]);
  assert.deepEqual(w(0, 20), [0, 16.1]);
  assert.deepEqual(w(5, 17), [13.3, 53.1]);
  assert.deepEqual(w(20, 64), [21.2, 43.4]);
});

test("panel: resumen cuenta tibios como no, 20 de 64 → 31.3 %", () => {
  const dir = panelFalso({ n: 64 });
  for (let i = 1; i <= 64; i++) responder(dir, cid(i), i <= 20 ? "compro" : i <= 36 ? "lo_pensaria" : "no_compro");
  const r = resumir(dir);
  assert.equal(r.tasa, 0.313);
  assert.deepEqual(r.intervalo, [0.212, 0.434]);
  assert.equal(r.tibios, 16);
  assert.equal(r.no_compran, 28);
  assert.equal(r.tipo_evidencia, "simulada");
  assert.equal(r.motivos_no[0].frases.length, 3);
  assert.equal(r.factor_calibracion, null);
});

test("panel: índice de complacencia con los controles", () => {
  const caso = (c, compran) => {
    const dir = panelFalso({ n: 12, c });
    for (let i = 1; i <= 12; i++) responder(dir, cid(i), "no_compro");
    for (let k = 0; k < c; k++) responder(dir, cid(13 + k), k < compran ? "compro" : "no_compro");
    return resumir(dir).complacencia.alerta;
  };
  assert.equal(caso(8, 1), false);
  assert.equal(caso(8, 2), true);
  assert.equal(caso(3, 1), false);
  assert.equal(caso(3, 2), true);
});

test("panel: grupo de 9 es muestra chica; tres textos iguales y más de 15 % sin respuesta prenden alerta", () => {
  const dir = panelFalso({ n: 20, segmento: (i) => (i <= 9 ? "estudiantes" : "oficinistas") });
  for (let i = 1; i <= 16; i++) responder(dir, cid(i), "no_compro", i <= 3 ? { en_sus_palabras: "No me interesa para nada, gracias." } : {});
  const r = resumir(dir);
  assert.equal(r.por_grupo.segmento.find((g) => g.grupo === "estudiantes").muestra_chica, true);
  const ids = r.alertas.map((a) => a.id);
  assert.ok(ids.includes("clonadas"));
  assert.ok(ids.includes("panel_incompleto"));
});

test("panel: prueba de signos y comparar", () => {
  const p4 = (a, b) => Math.round(pruebaSignos(a, b) * 10000) / 10000;
  assert.equal(p4(5, 0), 0.0625);
  assert.equal(p4(4, 0), 0.125);
  assert.equal(p4(9, 2), 0.0654);
  assert.equal(p4(6, 3), 0.5078);
  const A = panelFalso({ n: 12 });
  const B = panelFalso({ n: 12, pareado: A });
  for (let i = 1; i <= 12; i++) {
    responder(A, cid(i), "no_compro");
    responder(B, cid(i), i <= 5 ? "compro" : "no_compro");
  }
  const r = correr(["comparar", A, B, "--json"]);
  assert.equal(r.status, 0, r.stderr);
  const c = JSON.parse(r.stdout);
  assert.equal(c.de_no_a_si, 5);
  assert.equal(c.veredicto, "mejoró");
  assert.equal(correr(["comparar", B, A]).status, 1);
});

test("panel: calibrar 16 de 140 contra 38 % → 0.30; 10 de 25 se niega", () => {
  const dir = tmp("cal-");
  fs.writeFileSync(path.join(dir, "resumen.json"), JSON.stringify({ tasa: 0.38, n_validos: 64 }));
  const c = calibrar({ panelDir: dir, vieron: 140, compraron: 16, fuente: "preventa, lo pegó Ana", fecha: "2026-12-14" });
  assert.equal(c.factor, 0.3);
  const rel = path.relative(process.cwd(), dir);
  const ruta = (rel.startsWith("..") || path.isAbsolute(rel) ? path.basename(dir) : rel).replace(/\/?$/, "/");
  assert.equal(c.linea, `- [2026-12-14] calibración · panel 38 % (n=64, ${ruta}) · real 11 % (16/140, preventa, lo pegó Ana) · factor 0.30`);
  assert.ok(!c.linea.includes(os.tmpdir()), "la línea no lleva la ruta absoluta");
  assert.equal(correr(["calibrar", "--panel", dir, "--vieron", "25", "--compraron", "10", "--fuente", "x"]).status, 1);
});

test("panel: costo de 64 y del rápido (24), y con costo medido", () => {
  const c64 = costo({ n: 64 });
  assert.equal(c64.despachos, 72);
  assert.equal(c64.olas, 9);
  assert.equal(c64.modo, "estimado");
  assert.equal(N_RAPIDO, 24);
  const c24 = costo({ n: N_RAPIDO });
  assert.equal(c24.despachos, 27);
  assert.equal(c24.olas, 4);
  assert.equal(costo({ n: 64, medido: 5200 }).centro, 72 * 5200);
});

test("panel: aprendizajes recién instalado (solo «Formato:») no cuenta como medición", () => {
  const recien = [
    "## Calibración (panel contra realidad)",
    "Formato: `- [AAAA-MM-DD] calibración · panel 38 % (n=64, trabajo/2026-12-14-panel/) · real 11 % (16/140, preventa) · factor 0.30`",
    "## Costo del panel",
    "Formato: `- [AAAA-MM-DD] costo del panel · 5200 tokens por comprador (medido en trabajo/2026-12-14-panel/)`",
  ].join("\n");
  assert.deepEqual(leerAprendizajes(recien), { factores: [], costos: [] });
  assert.equal(costo({ n: 64, aprendizajes: recien }).modo, "estimado");
  const con = recien + "\n- [2027-01-20] calibración · panel 38 % (n=64, trabajo/x/) · real 11 % (16/140, preventa) · factor 0.30\n- [2027-01-20] costo del panel · 5200 tokens por comprador (medido en trabajo/x/)";
  assert.equal(costo({ n: 64, aprendizajes: con }).modo, "medido");
  const dir = panelFalso({ n: 12 });
  for (let i = 1; i <= 12; i++) responder(dir, cid(i), i <= 4 ? "compro" : "no_compro");
  const r = resumir(dir, { aprendizajes: con });
  assert.equal(r.factor_calibracion, 0.3);
  assert.equal(r.tasa_calibrada, 0.1);
});

test("panel: CLI --help 0, opción desconocida 2, N fuera de rango 2", () => {
  assert.equal(correr(["--help"]).status, 0);
  assert.equal(correr(["costo", "--raro"]).status, 2);
  assert.equal(correr(["costo", "--n", "5"]).status, 2);
  assert.equal(correr(["nada"]).status, 2);
});

test("panel: una línea de calibración con punto final («factor 0.30.») o coma decimal se lee igual que en veredicto", () => {
  const t = "- [2027-01-20] calibración · panel 38 % · real 11 % · factor 0.30.\n- [2027-02-20] calibración · factor 0,5";
  assert.deepEqual(leerAprendizajes(t).factores, [0.3, 0.5]);
});

test("panel: el costo estimado sale marcado sin medir y cuenta al menos tres turnos por comprador", () => {
  const c = costo({ n: N_RAPIDO });
  assert.equal(c.sin_medir, true);
  // Cota baja: 3 turnos × 3 000 de arranque por cada uno de los 27 subagentes, sin contar ficha ni salida.
  assert.ok(c.tokens_min > 27 * 3 * 3000);
  assert.equal(costo({ n: N_RAPIDO, medido: 5200 }).sin_medir, undefined);
});

test("panel: calibrar se niega con un panel complaciente y con 0 compras reales (factor 0 vetaría siempre)", () => {
  const dir = tmp("cal-");
  fs.writeFileSync(path.join(dir, "resumen.json"), JSON.stringify({ tasa: 0.38, n_validos: 64, complacencia: { controles: 8, compraron_control: 3, alerta: true } }));
  assert.throws(() => calibrar({ panelDir: dir, vieron: 140, compraron: 16, fuente: "x", fecha: "2026-12-14" }), /complaciente/);
  assert.equal(correr(["calibrar", "--panel", dir, "--vieron", "140", "--compraron", "16", "--fuente", "x"]).status, 1);
  fs.writeFileSync(path.join(dir, "resumen.json"), JSON.stringify({ tasa: 0.38, n_validos: 64, complacencia: { alerta: false } }));
  assert.throws(() => calibrar({ panelDir: dir, vieron: 140, compraron: 0, fuente: "x", fecha: "2026-12-14" }), /nadie pagó/);
  const trabajo = path.join(tmp("proy-"), "trabajo", "2026-12-14-panel");
  fs.mkdirSync(trabajo, { recursive: true });
  fs.writeFileSync(path.join(trabajo, "resumen.json"), JSON.stringify({ tasa: 0.38, n_validos: 64 }));
  assert.match(calibrar({ panelDir: trabajo, vieron: 140, compraron: 16, fuente: "x", fecha: "2026-12-14" }).linea, /\(n=64, trabajo\/2026-12-14-panel\/\)/);
});
