#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// acta.mjs — revisa los memos y las réplicas de los tres lentes de la junta y hace el conteo: puntos por lente y
// total, cuántos criterios tienen dato, cuáles quedaron en rojo, postura final y el resultado con una regla fija.
// Quien orquesta no cuenta a mano: el conteo sale de aquí. Sin red.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------------------------------------------------------
// Constantes (cada una con su porqué)
// ---------------------------------------------------------------------------------------------------------------
// Seis criterios por lente: caben en un memo de una página y obligan a elegir qué importa.
export const CRITERIOS_POR_LENTE = 6;
// Escala de 0 a 3: cuatro escalones, cada uno con definición; no hay punto medio cómodo donde esconderse.
export const PUNTOS_MAX = 3;
// Un criterio sostenido solo por un supuesto no puede valer 3: sin dato no es «fuerte».
export const TOPE_SUPUESTO = 2;
// Un criterio con 0 o 1 punto queda «en rojo» (nada lo sostiene o solo un supuesto débil).
export const ROJO_HASTA = 1;
// Los tres lentes y sus seis criterios, en el orden en que se escriben en el memo.
export const LENTES = {
  oferta: ["dolor", "cambio", "credibilidad", "friccion", "comparacion", "urgencia"],
  ventaja: ["por_que_tu", "copia", "canal", "costo_de_llegar", "repeticion", "momento"],
  experiencia: ["promesa_clara", "primer_uso", "lo_que_sobra", "punta_a_punta", "consistencia", "detalle"],
};
export const POSTURAS = ["adelante", "adelante_si", "asi_no"];
export const TEXTO_POSTURA = {
  adelante: "Lo probaría ya",
  adelante_si: "Lo probaría si cambia esto",
  asi_no: "Así no lo probaría",
};
// Cuántas cosas «tendrían que ser verdad» pide cada memo: tres obligan a priorizar sin quedarse en una sola apuesta.
const VERDADES = 3;

const AYUDA = `acta.mjs — conteo de la junta de tres lentes (skill junta).

Uso:
  node acta.mjs revisar --carpeta <dir> [--json]
  node acta.mjs acta --carpeta <dir> [--json]

En <dir> busca lente-oferta.md, lente-ventaja.md, lente-experiencia.md y, si existen, lente-<x>-replica.md.
De cada archivo toma el último bloque \`\`\`json.

revisar  valida memos y réplicas.
acta     valida y escribe <dir>/acta.json con puntos (de ${CRITERIOS_POR_LENTE * PUNTOS_MAX} por lente), respaldo, criterios en rojo,
         posturas finales y el resultado.

Resultado: asi_no si dos o más lentes terminan en asi_no; adelante si ninguno termina en asi_no y al menos dos
terminan en adelante; en cualquier otro caso adelante_si.

Salida: 0 = válido · 1 = no pasa · 2 = error de uso.`;

class ErrorUso extends Error {}

function leerArgs(argv) {
  const a = { pos: [] };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === "--help" || t === "-h") a.ayuda = true;
    else if (t === "--json") a.json = true;
    else if (t === "--carpeta") {
      a.carpeta = argv[++i];
      if (a.carpeta === undefined) throw new ErrorUso("a --carpeta le falta su valor");
    } else if (t.startsWith("--")) throw new ErrorUso(`opción desconocida: ${t}`);
    else a.pos.push(t);
  }
  return a;
}

// Devuelve el contenido del último bloque ```json de un texto, ya interpretado, o lanza un error legible.
export function ultimoJson(texto) {
  const bloques = [...texto.matchAll(/```json\s*\n([\s\S]*?)```/g)];
  if (!bloques.length) throw new Error("no tiene bloque ```json al final");
  try {
    return JSON.parse(bloques[bloques.length - 1][1]);
  } catch (e) {
    throw new Error(`el bloque JSON está roto (${e.message})`);
  }
}

export function validarMemo(m, lente) {
  const e = [];
  if (!m || typeof m !== "object") return ["el bloque JSON no es un objeto"];
  if (m.lente !== lente) e.push(`«lente» debe ser «${lente}»`);
  const ids = LENTES[lente];
  if (!Array.isArray(m.criterios)) e.push("faltan los criterios");
  else {
    const vistos = m.criterios.map((c) => c && c.id);
    if (m.criterios.length !== CRITERIOS_POR_LENTE || ids.some((id) => !vistos.includes(id)) || new Set(vistos).size !== vistos.length)
      e.push(`los criterios deben ser exactamente: ${ids.join(", ")}`);
    for (const c of m.criterios) {
      if (!c || !ids.includes(c.id)) {
        if (c && c.id) e.push(`criterio «${c.id}» no es de este lente`);
        continue;
      }
      if (!Number.isInteger(c.puntos) || c.puntos < 0 || c.puntos > PUNTOS_MAX) e.push(`${c.id}: puntos debe ser entero de 0 a ${PUNTOS_MAX}`);
      if (!["dato", "supuesto"].includes(c.evidencia)) e.push(`${c.id}: evidencia debe ser «dato» o «supuesto»`);
      if (c.evidencia === "supuesto" && c.puntos > TOPE_SUPUESTO) e.push(`${c.id}: con «supuesto» no puede pasar de ${TOPE_SUPUESTO}`);
    }
  }
  if (!POSTURAS.includes(m.postura)) e.push(`postura debe ser una de ${POSTURAS.join(", ")}`);
  if (!Array.isArray(m.tendria_que_ser_verdad) || m.tendria_que_ser_verdad.length !== VERDADES)
    e.push(`tendria_que_ser_verdad debe traer exactamente ${VERDADES}`);
  if (m.condiciones !== undefined && !Array.isArray(m.condiciones)) e.push("condiciones debe ser una lista");
  if (m.preguntas !== undefined && !Array.isArray(m.preguntas)) e.push("preguntas debe ser una lista");
  return e;
}

export function validarReplica(r, lente) {
  const e = [];
  if (!r || typeof r !== "object") return ["el bloque JSON no es un objeto"];
  if (r.lente !== lente) e.push(`«lente» debe ser «${lente}»`);
  if (!POSTURAS.includes(r.postura_final)) e.push(`postura_final debe ser una de ${POSTURAS.join(", ")}`);
  if (typeof r.cambia !== "boolean") e.push("cambia debe ser true o false");
  if (r.desacuerdos !== undefined && !Array.isArray(r.desacuerdos)) e.push("desacuerdos debe ser una lista");
  return e;
}

export function resultado(posturasFinales) {
  const no = posturasFinales.filter((p) => p === "asi_no").length;
  const si = posturasFinales.filter((p) => p === "adelante").length;
  if (no >= 2) return "asi_no";
  if (no === 0 && si >= 2) return "adelante";
  return "adelante_si";
}

// Lee la carpeta y devuelve { errores, avisos, memos, replicas }.
export function leerCarpeta(dir) {
  const errores = [];
  const avisos = [];
  const memos = {};
  const replicas = {};
  for (const lente of Object.keys(LENTES)) {
    const f = path.join(dir, `lente-${lente}.md`);
    if (!fs.existsSync(f)) {
      errores.push(`falta el memo lente-${lente}.md`);
      continue;
    }
    try {
      const m = ultimoJson(fs.readFileSync(f, "utf8"));
      const e = validarMemo(m, lente);
      if (e.length) errores.push(...e.map((x) => `lente-${lente}.md: ${x}`));
      else memos[lente] = m;
    } catch (err) {
      errores.push(`lente-${lente}.md: ${err.message}`);
    }
    const fr = path.join(dir, `lente-${lente}-replica.md`);
    if (fs.existsSync(fr)) {
      try {
        const r = ultimoJson(fs.readFileSync(fr, "utf8"));
        const e = validarReplica(r, lente);
        if (e.length) errores.push(...e.map((x) => `lente-${lente}-replica.md: ${x}`));
        else replicas[lente] = r;
      } catch (err) {
        errores.push(`lente-${lente}-replica.md: ${err.message}`);
      }
    }
  }
  const nRep = Object.keys(replicas).length;
  if (nRep > 0 && nRep < 3) avisos.push(`solo hay ${nRep} réplicas de 3; los demás lentes quedan con su postura inicial`);
  return { errores, avisos, memos, replicas };
}

export function contar(memos, replicas = {}) {
  const por_lente = Object.keys(LENTES).map((lente) => {
    const m = memos[lente];
    const r = replicas[lente];
    const puntos = m.criterios.reduce((s, c) => s + c.puntos, 0);
    const postura_final = r ? r.postura_final : m.postura;
    return {
      lente,
      puntos,
      puntos_max: CRITERIOS_POR_LENTE * PUNTOS_MAX,
      respaldo: m.criterios.filter((c) => c.evidencia === "dato").length,
      en_rojo: m.criterios.filter((c) => c.puntos <= ROJO_HASTA).map((c) => c.id),
      postura_inicial: m.postura,
      postura_final,
      postura_texto: TEXTO_POSTURA[postura_final],
      cambio_en_replica: !!r && r.postura_final !== m.postura,
      condiciones: m.condiciones || [],
      tendria_que_ser_verdad: m.tendria_que_ser_verdad,
      preguntas: m.preguntas || [],
      desacuerdos: r ? r.desacuerdos || [] : [],
    };
  });
  const res = resultado(por_lente.map((l) => l.postura_final));
  return {
    por_lente,
    total: por_lente.reduce((s, l) => s + l.puntos, 0),
    total_max: 3 * CRITERIOS_POR_LENTE * PUNTOS_MAX,
    respaldo_total: por_lente.reduce((s, l) => s + l.respaldo, 0),
    criterios_total: 3 * CRITERIOS_POR_LENTE,
    con_replica: Object.keys(replicas).length === 3,
    resultado: res,
    resultado_texto: TEXTO_POSTURA[res],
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
  const cmd = a.pos[0];
  if (!["revisar", "acta"].includes(cmd) || !a.carpeta) {
    console.error("Error de uso: node acta.mjs revisar|acta --carpeta <dir>. Corre con --help.");
    return 2;
  }
  if (!fs.existsSync(a.carpeta) || !fs.statSync(a.carpeta).isDirectory()) {
    console.error(`Error de uso: no existe la carpeta ${a.carpeta}.`);
    return 2;
  }
  const { errores, avisos, memos, replicas } = leerCarpeta(a.carpeta);
  if (errores.length) {
    if (a.json) console.log(JSON.stringify({ valido: false, errores, avisos }, null, 2));
    else console.log("No pasa:\n" + errores.map((x) => `- ${x}`).join("\n"));
    return 1;
  }
  if (cmd === "revisar") {
    if (a.json) console.log(JSON.stringify({ valido: true, errores: [], avisos, replicas: Object.keys(replicas).length }, null, 2));
    else {
      console.log(`Pasa: 3 memos y ${Object.keys(replicas).length} réplicas válidas.`);
      for (const av of avisos) console.log(`Aviso: ${av}`);
    }
    return 0;
  }
  const acta = { ...contar(memos, replicas), avisos };
  fs.writeFileSync(path.join(a.carpeta, "acta.json"), JSON.stringify(acta, null, 2) + "\n");
  if (a.json) console.log(JSON.stringify(acta, null, 2));
  else {
    console.log(`Resultado: ${acta.resultado_texto} (${acta.resultado})`);
    for (const l of acta.por_lente)
      console.log(`- ${l.lente}: ${l.puntos}/${l.puntos_max} · ${l.respaldo} con dato · ${l.postura_texto}${l.en_rojo.length ? ` · en rojo: ${l.en_rojo.join(", ")}` : ""}`);
    console.log(`Total: ${acta.total}/${acta.total_max} · respaldo ${acta.respaldo_total}/${acta.criterios_total}`);
    for (const av of avisos) console.log(`Aviso: ${av}`);
  }
  return 0;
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
