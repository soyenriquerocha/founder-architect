#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// paquete.mjs — comprueba que un paquete (lo central, extras, garantía y límite) no se coma lo que deja cada venta.
// Lee paquete.json y el resultado.json de la skill cfo. Sin red.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------------------------------------------------------
// Constantes (cada una con su porqué)
// ---------------------------------------------------------------------------------------------------------------
// Más de tres extras ya nadie los lee, y cada uno cuesta en cada venta.
export const MAX_EXTRAS = 3;
// Una garantía que se come más de la cuarta parte de lo que deja la venta deja de ser promesa y se vuelve el negocio.
export const TOPE_GARANTIA = 0.25;
// Un extra con alivio 0 o 1 casi no quita el freno: se avisa que sobra.
const ALIVIO_QUE_SOBRA = 1;
// Los ocho motivos de «no» del panel: cada extra tiene que quitar uno de estos frenos.
export const FRENOS = ["no_lo_necesito", "muy_caro", "no_les_creo", "ya_tengo_como", "mucho_lio", "ahora_no", "no_entendi", "otro"];

const AYUDA = `paquete.mjs — revisa que tu paquete no te cueste la ganancia (skill oferta).

Uso:
  node paquete.mjs --paquete paquete.json --resultado resultado.json [--salida paquete-resultado.json] [--json]

Calcula: costo de extras (suma de costo_por_venta), costo de garantía (tasa_reclamo × costo_por_reclamo) y
contribución después = contribución ponderada − extras − garantía.

No pasa si: más de ${MAX_EXTRAS} extras · un extra sin freno válido · garantía mayor al ${TOPE_GARANTIA * 100} % de la contribución ·
contribución después ≤ 0 · un límite que no es real · un límite por fecha sin fecha_fin.

Salida: 0 = pasa · 1 = no pasa o datos inválidos · 2 = error de uso.`;

class ErrorUso extends Error {}

function leerArgs(argv) {
  const a = {};
  const conValor = new Set(["--paquete", "--resultado", "--salida"]);
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === "--help" || t === "-h") a.ayuda = true;
    else if (t === "--json") a.json = true;
    else if (conValor.has(t)) {
      const v = argv[++i];
      if (v === undefined) throw new ErrorUso(`a ${t} le falta su valor`);
      a[t.slice(2)] = v;
    } else throw new ErrorUso(`opción desconocida: ${t}`);
  }
  return a;
}

const c = (n) => Math.round(Number(n) * 100);
const p = (cent) => Math.round(cent) / 100;
const esNum = (x) => typeof x === "number" && Number.isFinite(x);

export function evaluar(paquete, contribucion) {
  const problemas = [];
  const avisos = [];
  const extras = Array.isArray(paquete.extras) ? paquete.extras : [];
  if (extras.length > MAX_EXTRAS) problemas.push(`hay ${extras.length} extras; el máximo es ${MAX_EXTRAS}`);
  let costoExtras = 0;
  for (const x of extras) {
    if (!FRENOS.includes(x.freno)) problemas.push(`el extra «${x.nombre ?? "?"}» no dice qué freno quita (uno de: ${FRENOS.join(", ")})`);
    if (!esNum(x.costo_por_venta) || x.costo_por_venta < 0) problemas.push(`el extra «${x.nombre ?? "?"}» necesita costo_por_venta ≥ 0`);
    else costoExtras += c(x.costo_por_venta);
    if (esNum(x.alivio) && x.alivio <= ALIVIO_QUE_SOBRA) avisos.push(`el extra «${x.nombre}» casi no quita su freno (alivio ${x.alivio}): sobra`);
  }
  let costoGarantia = 0;
  const g = paquete.garantia;
  if (g) {
    if (!esNum(g.tasa_reclamo) || g.tasa_reclamo < 0 || g.tasa_reclamo > 1) problemas.push("garantia.tasa_reclamo debe ser una fracción entre 0 y 1");
    else if (!esNum(g.costo_por_reclamo) || g.costo_por_reclamo < 0) problemas.push("garantia.costo_por_reclamo debe ser ≥ 0");
    else costoGarantia = g.tasa_reclamo * c(g.costo_por_reclamo);
    if (g.fuente_tasa === "estimado") avisos.push("la tasa de reclamo es estimada: mídela con tus primeras 20 ventas");
  }
  const contr = c(contribucion);
  const garantiaPct = contr > 0 ? costoGarantia / contr : null;
  if (garantiaPct !== null && garantiaPct > TOPE_GARANTIA)
    problemas.push(`la garantía se come el ${(garantiaPct * 100).toFixed(1)} % de lo que deja la venta (tope ${TOPE_GARANTIA * 100} %)`);
  const despues = contr - costoExtras - costoGarantia;
  if (despues <= 0) problemas.push("después de extras y garantía cada venta deja 0 o menos");
  const l = paquete.limite;
  if (l) {
    if (l.real !== true) problemas.push("el límite no es real: si no es verdad, no va");
    if (l.tipo === "fecha" && !l.fecha_fin) problemas.push("un límite por fecha necesita fecha_fin");
    if (!["cupo", "fecha"].includes(l.tipo)) problemas.push("limite.tipo debe ser «cupo» o «fecha»");
  }
  const porVenta = costoExtras + costoGarantia;
  return {
    pasa: problemas.length === 0,
    contribucion_antes: p(contr),
    costo_extras: p(costoExtras),
    costo_garantia: p(costoGarantia),
    garantia_pct: garantiaPct === null ? null : Math.round(garantiaPct * 1000) / 1000,
    contribucion_despues: p(despues),
    si_para_numeros: `costos=+${p(porVenta)}`,
    problemas,
    avisos,
  };
}

function main(argv) {
  let a;
  try {
    a = leerArgs(argv);
  } catch (e) {
    console.error(`Error de uso: ${e.message}. Corre con --help.`);
    return 2;
  }
  if (a.ayuda) {
    console.log(AYUDA);
    return 0;
  }
  if (!a.paquete || !a.resultado) {
    console.error("Error de uso: hacen falta --paquete y --resultado. Corre con --help.");
    return 2;
  }
  for (const f of [a.paquete, a.resultado]) {
    if (!fs.existsSync(f)) {
      console.error(`Error de uso: no existe ${f}.`);
      return 2;
    }
  }
  let paquete, resultado;
  try {
    paquete = JSON.parse(fs.readFileSync(a.paquete, "utf8"));
    resultado = JSON.parse(fs.readFileSync(a.resultado, "utf8"));
  } catch (e) {
    console.error(`No pude leer el JSON: ${e.message}`);
    return 1;
  }
  if (!esNum(resultado.contribucion_ponderada)) {
    console.error("resultado.json no trae contribucion_ponderada: corre primero numeros.mjs de la skill cfo.");
    return 1;
  }
  const r = evaluar(paquete, resultado.contribucion_ponderada);
  if (a.salida) fs.writeFileSync(a.salida, JSON.stringify(r, null, 2) + "\n");
  if (a.json) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(`Contribución: ${r.contribucion_antes} → ${r.contribucion_despues} (extras ${r.costo_extras}, garantía ${r.costo_garantia})`);
    console.log(r.pasa ? "Pasa." : "No pasa:");
    for (const x of r.problemas) console.log(`- ${x}`);
    for (const x of r.avisos) console.log(`Aviso: ${x}`);
    console.log(`Para recalcular los números: numeros.mjs --si ${r.si_para_numeros}`);
  }
  return r.pasa ? 0 : 1;
}

// Se compara la ruta real de los dos lados: invocado por un enlace simbólico (~/.claude enlazado, /tmp en macOS) o con
// otra forma de la misma ruta, una comparación de texto fallaría y el script saldría con 0 sin hacer nada.
const rutaReal = (p) => {
  try {
    return fs.realpathSync(p);
  } catch {
    return path.resolve(p);
  }
};
if (process.argv[1] && rutaReal(process.argv[1]) === rutaReal(fileURLToPath(import.meta.url))) {
  process.exitCode = main(process.argv.slice(2));
}
