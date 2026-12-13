#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// competidores.mjs — revisa el CSV de competidores (12 columnas, 4 tipos) y saca estadísticas de precios solo entre
// cosas equivalentes (misma unidad de precio). No baja nada de internet: trabaja con lo que la persona pegó o exportó.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { leerMonto } from "./montos.mjs";

// ---------------------------------------------------------------------------------------------------------------
// Constantes (cada una con su porqué)
// ---------------------------------------------------------------------------------------------------------------
// Con menos de tres competidores directos (mismo producto u otra forma) no hay contra qué comparar un precio.
export const MIN_DIRECTOS = 3;
// Medio año: los precios de la región se mueven más rápido que eso; un dato más viejo se marca para actualizarlo.
export const DATO_VIEJO_DIAS = 180;
// La mediana de dos números no dice nada: por unidad de precio hacen falta al menos tres precios.
export const MIN_PRECIOS_GRUPO = 3;
// Encabezado exacto, en este orden.
export const COLUMNAS = ["nombre", "tipo", "donde_vende", "que_vende", "precio", "unidad_precio", "para_quien",
  "lo_que_promete", "queja_repetida", "fuente", "enlace", "fecha_dato"];
export const TIPOS = ["mismo_producto", "otra_forma", "por_su_cuenta", "podria_entrar"];
export const FUENTES = ["lo_pego_la_persona", "pagina_propia", "conector", "estimado"];
const MS_DIA = 86400000;

const AYUDA = `competidores.mjs — revisa tu mapa de competencia (skill competencia).

Uso:
  node competidores.mjs revisar <competidores.csv> [--hoy AAAA-MM-DD] [--json]
  node competidores.mjs estadisticas <competidores.csv> [--salida estadisticas.json] [--json]

Columnas (en este orden): ${COLUMNAS.join(", ")}
tipo:   ${TIPOS.join(" · ")}
fuente: ${FUENTES.join(" · ")}

revisar       valida columnas, tipos, precios, fuentes y fechas; pide ${MIN_DIRECTOS} directos y una fila por_su_cuenta.
estadisticas  mínimo, mediana y máximo por unidad de precio (con ${MIN_PRECIOS_GRUPO} precios o más), conteo por tipo.

Precios: solo el número, sin separador de miles (45000 o 1200.50). «45.000» o «1,200» se rechazan por ambiguos.

Salida: 0 = pasa · 1 = no pasa · 2 = error de uso.`;

class ErrorUso extends Error {}

function leerArgs(argv) {
  const a = { pos: [] };
  const conValor = new Set(["--hoy", "--salida"]);
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === "--help" || t === "-h") a.ayuda = true;
    else if (t === "--json") a.json = true;
    else if (conValor.has(t)) {
      const v = argv[++i];
      if (v === undefined) throw new ErrorUso(`a ${t} le falta su valor`);
      a[t.slice(2)] = v;
    } else if (t.startsWith("--")) throw new ErrorUso(`opción desconocida: ${t}`);
    else a.pos.push(t);
  }
  return a;
}

// Lector de CSV propio: comillas dobles, comas y saltos de línea dentro de comillas, comillas escapadas ("").
export function leerCsv(texto) {
  const filas = [];
  let fila = [];
  let campo = "";
  let comillas = false;
  const t = texto.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      fila.push(campo); campo = "";
      if (fila.some((x) => x.trim() !== "")) filas.push(fila);
      fila = [];
    } else campo += c;
  }
  fila.push(campo);
  if (fila.some((x) => x.trim() !== "")) filas.push(fila);
  return filas;
}

function aObjetos(filas) {
  return filas.slice(1).map((f) => Object.fromEntries(COLUMNAS.map((c, i) => [c, (f[i] ?? "").trim()])));
}

// Fecha real: además de la forma AAAA-MM-DD, el día tiene que existir (Date.parse acepta 2026-02-30 y lo corre a marzo).
const fechaValida = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

// Precio de una fila en modo estricto: «45.000» o «1,200» se rechazan (en CO, AR, CL, UY o ES el punto separa miles y
// Number() leería 45). Devuelve { valor, error } como leerMonto; un precio vacío da valor NaN sin error.
const leerPrecio = (texto) => leerMonto(texto, "estricto");

export function revisar(texto, { hoy = null } = {}) {
  const filas = leerCsv(texto);
  const errores = [];
  const avisos = [];
  if (!filas.length) return { pasa: false, errores: ["el archivo está vacío"], avisos, filas: 0 };
  const enc = filas[0].map((x) => x.trim());
  if (enc.join(",") !== COLUMNAS.join(",")) {
    errores.push(`el encabezado debe ser exactamente: ${COLUMNAS.join(",")}`);
    return { pasa: false, errores, avisos, filas: filas.length - 1 };
  }
  const objs = aObjetos(filas);
  const hoyMs = hoy ? Date.parse(hoy + "T00:00:00Z") : Date.now();
  objs.forEach((o, i) => {
    const n = `fila ${i + 2} («${o.nombre || "sin nombre"}»)`;
    if (!o.nombre) errores.push(`${n}: falta nombre`);
    if (!TIPOS.includes(o.tipo)) errores.push(`${n}: tipo «${o.tipo}» no es uno de ${TIPOS.join(", ")}`);
    if (o.precio !== "") {
      const { valor, error } = leerPrecio(o.precio);
      if (error) errores.push(`${n}, celda precio: ${error}`);
      else if (!(Number.isFinite(valor) && valor >= 0)) errores.push(`${n}: precio debe ir vacío o ser un número ≥ 0`);
    }
    if (o.precio !== "" && !o.unidad_precio) errores.push(`${n}: con precio hace falta unidad_precio (por servicio, por mes…)`);
    if (!o.fuente) errores.push(`${n}: falta fuente`);
    else if (!FUENTES.includes(o.fuente)) errores.push(`${n}: fuente «${o.fuente}» no es una de ${FUENTES.join(", ")}`);
    if (!fechaValida(o.fecha_dato)) errores.push(`${n}: fecha_dato debe ir como AAAA-MM-DD`);
    else if ((hoyMs - Date.parse(o.fecha_dato + "T00:00:00Z")) / MS_DIA > DATO_VIEJO_DIAS)
      avisos.push({ id: "dato_viejo", texto: `${n}: el dato tiene más de ${DATO_VIEJO_DIAS} días; actualízalo` });
  });
  const directos = objs.filter((o) => o.tipo === "mismo_producto" || o.tipo === "otra_forma").length;
  if (directos < MIN_DIRECTOS) errores.push(`hay ${directos} competidores directos (mismo_producto u otra_forma); hacen falta ${MIN_DIRECTOS}`);
  if (!objs.some((o) => o.tipo === "por_su_cuenta")) errores.push("falta una fila por_su_cuenta (lo que hace el cliente solo, o no hacer nada)");
  return { pasa: errores.length === 0, errores, avisos, filas: objs.length, directos };
}

function mediana(xs) {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function estadisticas(texto) {
  const objs = aObjetos(leerCsv(texto));
  const por_tipo = Object.fromEntries(TIPOS.map((t) => [t, objs.filter((o) => o.tipo === t).length]));
  const grupos = new Map();
  const sin_precio = [];
  // Precios con forma ambigua (45.000, 1,200): no entran a ninguna cuenta; se listan para que la persona los corrija.
  const ilegibles = [];
  for (const o of objs) {
    const { valor, error } = leerPrecio(o.precio);
    if (error) { ilegibles.push({ nombre: o.nombre, precio: o.precio, error }); continue; }
    if (!Number.isFinite(valor)) { sin_precio.push(o.nombre); continue; }
    const u = o.unidad_precio.toLowerCase();
    if (!grupos.has(u)) grupos.set(u, []);
    grupos.get(u).push({ nombre: o.nombre, precio: valor });
  }
  const precios = [...grupos.entries()].map(([unidad, xs]) => {
    const vals = xs.map((x) => x.precio);
    if (vals.length < MIN_PRECIOS_GRUPO) return { unidad_precio: unidad, n: vals.length, pocos_precios: true, precios: xs };
    return { unidad_precio: unidad, n: vals.length, pocos_precios: false, minimo: Math.min(...vals), mediana: mediana(vals), maximo: Math.max(...vals), precios: xs };
  });
  return { filas: objs.length, por_tipo, precios, sin_precio, ilegibles };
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
  const [cmd, archivo] = a.pos;
  if (!["revisar", "estadisticas"].includes(cmd) || !archivo) {
    console.error("Error de uso: node competidores.mjs revisar|estadisticas <competidores.csv>. Corre con --help.");
    return 2;
  }
  if (a.hoy && !fechaValida(a.hoy)) {
    console.error("Error de uso: --hoy va como AAAA-MM-DD.");
    return 2;
  }
  if (!fs.existsSync(archivo)) {
    console.error(`Error de uso: no existe ${archivo}.`);
    return 2;
  }
  const texto = fs.readFileSync(archivo, "utf8");
  if (cmd === "revisar") {
    const r = revisar(texto, { hoy: a.hoy });
    if (a.json) console.log(JSON.stringify(r, null, 2));
    else {
      console.log(r.pasa ? `Pasa: ${r.filas} filas, ${r.directos} directos.` : "No pasa:");
      for (const e of r.errores) console.log(`- ${e}`);
      for (const av of r.avisos) console.log(`Aviso: ${av.texto}`);
    }
    return r.pasa ? 0 : 1;
  }
  const est = estadisticas(texto);
  if (a.salida) fs.writeFileSync(a.salida, JSON.stringify(est, null, 2) + "\n");
  if (a.json) console.log(JSON.stringify(est, null, 2));
  else {
    console.log(`Filas: ${est.filas} · por tipo: ${Object.entries(est.por_tipo).map(([k, v]) => `${k} ${v}`).join(", ")}`);
    for (const g of est.precios)
      console.log(g.pocos_precios ? `${g.unidad_precio}: pocos precios (${g.n})` : `${g.unidad_precio}: n ${g.n} · mínimo ${g.minimo} · mediana ${g.mediana} · máximo ${g.maximo}`);
    if (est.sin_precio.length) console.log(`Sin precio: ${est.sin_precio.join(", ")}`);
    for (const x of est.ilegibles) console.log(`Precio ilegible (${x.nombre}): ${x.error}`);
  }
  return est.ilegibles.length ? 1 : 0;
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
