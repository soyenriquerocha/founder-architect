#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// sensibilidad.mjs — rango de precio aceptable con el método Van Westendorp (cuatro preguntas de precio por persona),
// escrito desde la definición pública del método. Lee una encuesta real en CSV o las respuestas de un panel simulado.
// Las curvas son escalonadas: se evalúan solo en los precios que aparecen en los datos, sin rejilla. Sin red.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { leerMonto } from "./montos.mjs";

// ---------------------------------------------------------------------------------------------------------------
// Constantes (cada una con su porqué)
// ---------------------------------------------------------------------------------------------------------------
// Con menos de 12 respuestas válidas, cada persona mueve las curvas más de 8 puntos y los cruces bailan: no se calcula.
export const MIN_VALIDAS = 12;
// Por debajo de 30 se calcula, pero se marca «muestra chica»: el rango todavía puede moverse bastante.
export const AVISO_CHICA = 30;
// Si se descarta más del 30 % de las filas, lo más probable es que la pregunta no se entendió; se dice.
export const DESCARTE_ALTO = 0.3;
// Las cuatro preguntas, en el orden en que deben crecer los precios.
const COLUMNAS = ["regalado", "ganga", "caro", "prohibitivo"];

const AYUDA = `sensibilidad.mjs — rango de precio aceptable con el método Van Westendorp (skill precios).

Uso:
  node sensibilidad.mjs --csv encuesta.csv [--precio-actual 580] [--salida sensibilidad.json] [--json]
  node sensibilidad.mjs --panel trabajo/2026-12-14-panel [--precio-actual 580] [--salida sensibilidad.json] [--json]

Entrada: por persona, cuatro precios (columnas ${COLUMNAS.join(", ")}):
  regalado     tan barato que dudaría de la calidad
  ganga        barato, una buena compra
  caro         caro, pero lo pensaría
  prohibitivo  tan caro que ni lo considera

Se descartan filas incompletas, con algún valor ≤ 0 o fuera de orden.
Con --panel se leen respuestas/*.json y se ignoran las de control y las que no traen precios.

Salida: 0 = calculó · 1 = muestra insuficiente (menos de ${MIN_VALIDAS} válidas) o datos ilegibles · 2 = error de uso.`;

class ErrorUso extends Error {}

function leerArgs(argv) {
  const a = {};
  const conValor = new Set(["--csv", "--panel", "--precio-actual", "--salida"]);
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

// Lector de CSV mínimo: comillas dobles, comas y saltos de línea dentro de comillas, comillas escapadas ("").
export function leerCsv(texto, sep = ",") {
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
    else if (c === sep) { fila.push(campo); campo = ""; }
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

// Excel con configuración regional de Argentina, Chile, Colombia o España exporta el CSV con «;» (la coma es el
// separador decimal). Se detecta mirando la primera línea: si trae más «;» que «,», el separador es «;».
export function separadorDe(texto) {
  const primera = texto.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  const pc = (primera.match(/;/g) || []).length;
  const c = (primera.match(/,/g) || []).length;
  return pc > c ? ";" : ",";
}

// Los montos se leen con montos.mjs según el separador: con «;» «1.500» son mil quinientos y «12,5» doce y medio;
// con «,» un «20.000» es ambiguo y se rechaza con un mensaje claro (nunca se adivina un número).
export function filasDeCsv(texto) {
  const sep = separadorDe(texto);
  const filas = leerCsv(texto, sep);
  if (!filas.length) return [];
  const enc = filas[0].map((x) => x.trim().toLowerCase());
  const idx = COLUMNAS.map((c) => enc.indexOf(c));
  if (idx.some((i) => i < 0))
    throw new Error(`el CSV debe traer las columnas ${COLUMNAS.join(", ")} en la primera fila (encontré: ${enc.join(" | ") || "nada"}). ` +
      "Acepto separador «,» o «;»; si usaste tabulador u otro, vuelve a exportar como CSV");
  const contexto = sep === ";" ? "puntoycoma" : "coma";
  const errores = [];
  const salida = filas.slice(1).map((f, n) =>
    Object.fromEntries(COLUMNAS.map((c, k) => {
      const { valor, error } = leerMonto(f[idx[k]], contexto);
      if (error) errores.push(`fila ${n + 2}, ${c}: ${error}`);
      return [c, valor];
    })),
  );
  // Máximo de errores que se listan: con cinco ya se ve el patrón y el mensaje sigue cabiendo en pantalla.
  const MAX_LISTA = 5;
  if (errores.length)
    throw new Error(`${errores.length} monto(s) no se pueden leer sin adivinar:\n- ${errores.slice(0, MAX_LISTA).join("\n- ")}` +
      (errores.length > MAX_LISTA ? `\n- … y ${errores.length - MAX_LISTA} más` : "") +
      "\nCorrige esas celdas (o vuelve a exportar con «;» si tu Excel usa coma decimal) y repite");
  return salida;
}

function filasDePanel(carpeta) {
  const dirResp = path.join(carpeta, "respuestas");
  if (!fs.existsSync(dirResp)) throw new Error(`no existe ${dirResp}`);
  let controles = new Set();
  const pj = path.join(carpeta, "panel.json");
  if (fs.existsSync(pj)) {
    const panel = JSON.parse(fs.readFileSync(pj, "utf8"));
    controles = new Set((panel.personas || []).filter((p) => p.control).map((p) => p.id));
  }
  const filas = [];
  for (const f of fs.readdirSync(dirResp).filter((n) => /^C\d{3}\.json$/.test(n)).sort()) {
    let r;
    try {
      r = JSON.parse(fs.readFileSync(path.join(dirResp, f), "utf8"));
    } catch {
      continue;
    }
    if (controles.has(r.id) || !r.precios) continue;
    filas.push(r.precios);
  }
  return filas;
}

// Un valor ya leído (número) pasa tal cual; un texto se lee en modo estricto y, si es ambiguo, cuenta como inválido.
const num = (x) => leerMonto(x, "estricto").valor;

export function limpiar(filas) {
  const validas = [];
  let descartadas = 0;
  for (const f of filas) {
    const v = COLUMNAS.map((c) => num(f[c]));
    const ok = v.every((x) => Number.isFinite(x) && x > 0) && v[0] <= v[1] && v[1] <= v[2] && v[2] <= v[3];
    if (ok) validas.push({ regalado: v[0], ganga: v[1], caro: v[2], prohibitivo: v[3] });
    else descartadas++;
  }
  return { validas, descartadas };
}

function mediana(xs) {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Primer precio donde la curva que sube alcanza a la que baja; interpolación recta con el precio anterior.
// Si las dos curvas valen lo mismo en varios precios seguidos (un tramo plano: pasa mucho cuando «regalado» y
// «prohibitivo» no se traslapan y ambas quedan en 0), no hay un cruce único: se devuelve el punto medio del tramo y el
// tramo mismo, para avisarlo. Tomar el borde izquierdo sesgaría el precio hacia abajo.
function cruce(precios, baja, sube) {
  for (let i = 0; i < precios.length; i++) {
    const d1 = baja(precios[i]);
    const a1 = sube(precios[i]);
    if (a1 >= d1) {
      if (a1 === d1) {
        let j = i;
        while (j + 1 < precios.length && baja(precios[j + 1]) === sube(precios[j + 1])) j++;
        if (j > i) return { precio: (precios[i] + precios[j]) / 2, tramo: [precios[i], precios[j]] };
        return { precio: precios[i], tramo: null };
      }
      if (i === 0) return { precio: precios[i], tramo: null };
      const p0 = precios[i - 1];
      const d0 = baja(p0);
      const a0 = sube(p0);
      const t = (d0 - a0) / ((d0 - a0) + (a1 - d1));
      return { precio: p0 + t * (precios[i] - p0), tramo: null };
    }
  }
  return { precio: null, tramo: null };
}

const red = (x) => (x === null ? null : Math.round(x * 100) / 100);

export function analizar(filas, { fuente = "real", precioActual = null } = {}) {
  const { validas, descartadas } = limpiar(filas);
  const n = validas.length;
  const avisos = [];
  const base = { fuente, n_total: filas.length, n_validas: n, descartadas };
  if (n < MIN_VALIDAS) return { ...base, suficiente: false, avisos: [`solo hay ${n} respuestas válidas; hacen falta ${MIN_VALIDAS}`] };
  const parte = (fn) => validas.filter(fn).length / n;
  const R = (p) => parte((v) => v.regalado >= p);
  const G = (p) => parte((v) => v.ganga >= p);
  const C = (p) => parte((v) => v.caro <= p);
  const P = (p) => parte((v) => v.prohibitivo <= p);
  const precios = [...new Set(validas.flatMap((v) => COLUMNAS.map((c) => v[c])))].sort((a, b) => a - b);
  const cruces = {
    limite_bajo: cruce(precios, R, (p) => 1 - G(p)),
    limite_alto: cruce(precios, (p) => 1 - C(p), P),
    precio_optimo: cruce(precios, R, P),
    precio_indiferencia: cruce(precios, G, C),
  };
  const puntos = Object.fromEntries(Object.entries(cruces).map(([k, c]) => [k, red(c.precio)]));
  const tramos = {};
  for (const [k, c] of Object.entries(cruces)) {
    if (c.precio === null) avisos.push(`las curvas de ${k} no se cruzan con estos datos`);
    else if (c.tramo) {
      tramos[k] = c.tramo.map(red);
      avisos.push(`no hay cruce único en ${k}: las curvas coinciden de ${red(c.tramo[0])} a ${red(c.tramo[1])}; se usa el punto medio (${red(c.precio)}). Tómalo como zona, no como precio exacto`);
    }
  }
  if (n < AVISO_CHICA) avisos.push(`muestra chica: ${n} respuestas (conviene juntar ${AVISO_CHICA} o más)`);
  if (filas.length && descartadas / filas.length > DESCARTE_ALTO)
    avisos.push(`se descartó el ${Math.round((descartadas / filas.length) * 100)} % de las filas: revisa que la pregunta se haya entendido`);
  let posicion = null;
  if (precioActual !== null && puntos.limite_bajo !== null && puntos.limite_alto !== null) {
    posicion = precioActual < puntos.limite_bajo ? "debajo" : precioActual > puntos.limite_alto ? "encima" : "dentro";
  }
  return {
    ...base,
    suficiente: true,
    ...puntos,
    tramos_planos: tramos,
    medianas: Object.fromEntries(COLUMNAS.map((c) => [c, mediana(validas.map((v) => v[c]))])),
    precio_actual: precioActual,
    posicion_precio_actual: posicion,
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
  if (!!a.csv === !!a.panel) {
    console.error("Error de uso: usa --csv <archivo> o --panel <carpeta> (uno de los dos).");
    return 2;
  }
  let precioActual = null;
  if (a["precio-actual"] !== undefined) {
    // Con leerMonto y no con Number(): «45.000» son cuarenta y cinco mil en medio continente y Number() lo lee como 45.
    const { valor, error } = leerMonto(a["precio-actual"], "estricto");
    if (error) {
      console.error(`Error de uso: --precio-actual ${error}.`);
      return 2;
    }
    precioActual = valor;
    if (!Number.isFinite(precioActual) || precioActual <= 0) {
      console.error("Error de uso: --precio-actual debe ser un número > 0.");
      return 2;
    }
  }
  const origen = a.csv || a.panel;
  if (!fs.existsSync(origen)) {
    console.error(`Error de uso: no existe ${origen}.`);
    return 2;
  }
  let filas;
  try {
    filas = a.csv ? filasDeCsv(fs.readFileSync(a.csv, "utf8")) : filasDePanel(a.panel);
  } catch (e) {
    console.error(`No pude leer los datos: ${e.message}`);
    return 1;
  }
  const res = analizar(filas, { fuente: a.csv ? "real" : "simulada", precioActual });
  if (a.salida) fs.writeFileSync(a.salida, JSON.stringify(res, null, 2) + "\n");
  if (a.json) console.log(JSON.stringify(res, null, 2));
  else if (!res.suficiente) console.log(`No alcanza: ${res.avisos.join("; ")}.`);
  else {
    const et = res.fuente === "simulada" ? " (simulado)" : "";
    console.log(`Respuestas válidas: ${res.n_validas} de ${res.n_total}${et}`);
    console.log(`Rango aceptable: ${res.limite_bajo ?? "s/d"} a ${res.limite_alto ?? "s/d"}`);
    console.log(`Precio óptimo: ${res.precio_optimo ?? "s/d"} · indiferencia: ${res.precio_indiferencia ?? "s/d"}`);
    if (res.posicion_precio_actual) console.log(`Tu precio (${res.precio_actual}) queda ${res.posicion_precio_actual} del rango.`);
    for (const av of res.avisos) console.log(`Aviso: ${av}`);
  }
  return res.suficiente ? 0 : 1;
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
