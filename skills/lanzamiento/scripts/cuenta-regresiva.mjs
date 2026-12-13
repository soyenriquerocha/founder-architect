#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// cuenta-regresiva.mjs — arma la cuenta regresiva de tu lanzamiento: ordena las tareas según de qué depende cada una,
// calcula cuándo puede empezar cada tarea como muy pronto y como muy tarde, cuánta holgura (margen) tiene y cuál es la
// ruta crítica (la cadena de tareas que, si se atrasa un día, atrasa la salida). Es el método de ruta crítica de
// gestión de proyectos, que es público. Cuenta días naturales, sin festivos.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Menos de dos días de margen en una tarea es no tener margen: un proveedor que contesta tarde se lo come.
export const HOLGURA_MIN = 2;
// Los seis frentes de un lanzamiento. Sirven para agrupar; una tarea sin frente se acepta y queda en «otro».
export const FRENTES = ["permisos", "producto", "marca", "clientes", "equipo", "ensayo"];
// Milisegundos de un día. Las fechas se manejan en UTC para que el horario de verano no corra un día.
const DIA_MS = 86400000;

const AYUDA = `cuenta-regresiva.mjs — fechas, holguras y ruta crítica de tu lanzamiento.

Uso:
  node cuenta-regresiva.mjs --tareas tareas.json [--hoy AAAA-MM-DD] [--salida ruta.json] [--json]

tareas.json:
  { "fecha_lanzamiento": "2027-03-15",
    "tareas": [ { "id": "permiso", "tarea": "Tramitar el aviso de funcionamiento", "dias": 10,
                  "depende_de": [], "responsable": "Ana", "frente": "permisos" } ] }
  Frentes: ${FRENTES.join(", ")}.

Cuenta días naturales desde --hoy (si no lo pasas, hoy). No considera festivos.
Avisos: tarde (su inicio más tardío ya pasó), sin_aire (holgura menor a ${HOLGURA_MIN} días), no_llegas (no cabe).

Salida: 0 = llegas a la fecha · 1 = no llegas, hay un ciclo o una dependencia que no existe · 2 = error de uso.`;

export class ErrorUso extends Error {}

export function aDia(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) throw new ErrorUso(`«${iso}» no es una fecha AAAA-MM-DD.`);
  const [a, m, d] = iso.split("-").map(Number);
  const t = Date.UTC(a, m - 1, d);
  const f = new Date(t);
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) throw new ErrorUso(`«${iso}» no es una fecha real.`);
  return Math.round(t / DIA_MS);
}
export const aIso = (dia) => new Date(dia * DIA_MS).toISOString().slice(0, 10);

export function hoyIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Orden topológico (algoritmo de Kahn). Devuelve { orden } o { error } si hay ciclo o dependencia desconocida.
export function ordenar(tareas) {
  const ids = new Map(tareas.map((t) => [t.id, t]));
  for (const t of tareas) {
    for (const d of t.depende_de || []) {
      if (!ids.has(d)) return { error: `La tarea «${t.id}» depende de «${d}», que no existe.` };
    }
  }
  const pendientes = new Map(tareas.map((t) => [t.id, (t.depende_de || []).length]));
  const cola = tareas.filter((t) => pendientes.get(t.id) === 0).map((t) => t.id);
  const orden = [];
  while (cola.length) {
    const id = cola.shift();
    orden.push(id);
    for (const t of tareas) {
      if ((t.depende_de || []).includes(id)) {
        pendientes.set(t.id, pendientes.get(t.id) - 1);
        if (pendientes.get(t.id) === 0) cola.push(t.id);
      }
    }
  }
  if (orden.length !== tareas.length) {
    const atoradas = tareas.filter((t) => !orden.includes(t.id)).map((t) => t.id);
    return { error: `Hay un ciclo entre: ${atoradas.join(", ")}. Una tarea no puede depender de sí misma, ni en cadena.` };
  }
  return { orden };
}

function validar(datos) {
  const errores = [];
  if (!datos || typeof datos !== "object") return ["tareas.json no es un objeto."];
  if (!datos.fecha_lanzamiento) errores.push("Falta «fecha_lanzamiento».");
  if (!Array.isArray(datos.tareas) || datos.tareas.length === 0) errores.push("Falta la lista «tareas».");
  else {
    const vistos = new Set();
    for (const t of datos.tareas) {
      if (!t.id) errores.push("Hay una tarea sin «id».");
      else if (vistos.has(t.id)) errores.push(`El id «${t.id}» está repetido.`);
      vistos.add(t.id);
      if (!Number.isInteger(t.dias) || t.dias < 0) errores.push(`«${t.id}»: «dias» debe ser un entero mayor o igual a 0.`);
      if (t.depende_de != null && !Array.isArray(t.depende_de)) errores.push(`«${t.id}»: «depende_de» debe ser una lista.`);
    }
  }
  return errores;
}

export function calcular(datos, hoy) {
  const errores = validar(datos);
  if (errores.length) return { pasa: false, errores };
  const dHoy = aDia(hoy);
  const dSalida = aDia(datos.fecha_lanzamiento);
  const plazo = dSalida - dHoy;
  const tareas = datos.tareas;
  const ord = ordenar(tareas);
  if (ord.error) return { pasa: false, errores: [ord.error] };
  const porId = new Map(tareas.map((t) => [t.id, t]));
  const sucesores = new Map(tareas.map((t) => [t.id, []]));
  for (const t of tareas) for (const d of t.depende_de || []) sucesores.get(d).push(t.id);

  // Pasada hacia adelante: lo más temprano que puede empezar y terminar cada tarea, contando desde hoy (día 0).
  const ini = new Map();
  const fin = new Map();
  for (const id of ord.orden) {
    const t = porId.get(id);
    const e = Math.max(0, ...(t.depende_de || []).map((d) => fin.get(d)));
    ini.set(id, e);
    fin.set(id, e + t.dias);
  }
  const largo = Math.max(...fin.values());
  // Pasada hacia atrás desde el día de salida: lo más tarde que puede empezar cada tarea sin mover la fecha.
  const finTarde = new Map();
  const iniTarde = new Map();
  for (const id of [...ord.orden].reverse()) {
    const suc = sucesores.get(id);
    const lf = suc.length ? Math.min(...suc.map((s) => iniTarde.get(s))) : plazo;
    finTarde.set(id, lf);
    iniTarde.set(id, lf - porId.get(id).dias);
  }
  const holguras = ord.orden.map((id) => iniTarde.get(id) - ini.get(id));
  const minHolgura = Math.min(...holguras);
  const noLlegas = largo > plazo;

  const avisos = [];
  const filas = ord.orden.map((id) => {
    const t = porId.get(id);
    const h = iniTarde.get(id) - ini.get(id);
    const critica = h === minHolgura;
    const fila = {
      id,
      tarea: t.tarea ?? id,
      frente: FRENTES.includes(t.frente) ? t.frente : "otro",
      responsable: t.responsable ?? null,
      dias: t.dias,
      depende_de: t.depende_de || [],
      inicio_temprano: aIso(dHoy + ini.get(id)),
      fin_temprano: aIso(dHoy + fin.get(id)),
      inicio_tardio: aIso(dHoy + iniTarde.get(id)),
      fin_tardio: aIso(dHoy + finTarde.get(id)),
      holgura: h,
      critica,
    };
    if (iniTarde.get(id) < 0) avisos.push({ id: "tarde", tarea: id, texto: `«${fila.tarea}» tenía que empezar a más tardar el ${fila.inicio_tardio}: ya vas tarde.` });
    else if (h < HOLGURA_MIN) {
      // Holgura negativa: la salida pedida no deja tiempo para esta tarea (pasa cuando la cadena no cabe en el plazo).
      const margen = h < 0 ? `le faltan ${-h} día(s) para caber antes de la salida` : h === 0 ? "no tiene ningún día de margen" : `tiene ${h} día(s) de margen`;
      avisos.push({ id: "sin_aire", tarea: id, texto: `«${fila.tarea}» ${margen}: cualquier retraso mueve la salida.` });
    }
    return fila;
  });
  if (noLlegas) {
    avisos.unshift({ id: "no_llegas", texto: `La cadena más larga dura ${largo} días y faltan ${plazo}. La fecha más temprana posible es ${aIso(dHoy + largo)}.` });
  }

  // Vista por semana: qué tareas arrancan (como muy pronto) en cada semana contada desde hoy.
  const semanas = [];
  for (const f of filas) {
    const n = Math.floor((aDia(f.inicio_temprano) - dHoy) / 7) + 1;
    let s = semanas.find((x) => x.semana === n);
    if (!s) {
      s = { semana: n, desde: aIso(dHoy + (n - 1) * 7), hasta: aIso(dHoy + n * 7 - 1), empiezan: [] };
      semanas.push(s);
    }
    s.empiezan.push(f.id);
  }
  semanas.sort((a, b) => a.semana - b.semana);

  return {
    pasa: !noLlegas,
    hoy,
    fecha_lanzamiento: datos.fecha_lanzamiento,
    dias_disponibles: plazo,
    dias_cadena_mas_larga: largo,
    fecha_mas_temprana: aIso(dHoy + largo),
    no_llegas: noLlegas,
    ruta_critica: filas.filter((f) => f.critica).map((f) => f.id),
    tareas: filas,
    semanas,
    nota: "Días naturales, sin festivos.",
    avisos,
    errores: [],
  };
}

function leerArgs(argv) {
  const op = { tareas: null, hoy: null, salida: null, json: false, ayuda: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const valor = () => {
      const v = argv[++i];
      if (v === undefined) throw new ErrorUso(`Falta el valor de ${a}.`);
      return v;
    };
    if (a === "--help" || a === "-h") op.ayuda = true;
    else if (a === "--json") op.json = true;
    else if (a === "--tareas") op.tareas = valor();
    else if (a === "--hoy") op.hoy = valor();
    else if (a === "--salida") op.salida = valor();
    else throw new ErrorUso(`Opción desconocida: ${a}`);
  }
  return op;
}

export function main(argv = process.argv.slice(2)) {
  try {
    const op = leerArgs(argv);
    if (op.ayuda) {
      console.log(AYUDA);
      return 0;
    }
    if (!op.tareas) throw new ErrorUso("Falta --tareas. Mira --help.");
    let datos;
    try {
      datos = JSON.parse(fs.readFileSync(op.tareas, "utf8"));
    } catch (e) {
      throw new ErrorUso(`No pude leer ${op.tareas}: ${e.message}`);
    }
    const hoy = op.hoy ?? hoyIso();
    aDia(hoy);
    if (datos && datos.fecha_lanzamiento) aDia(datos.fecha_lanzamiento);
    const out = calcular(datos, hoy);
    if (op.salida && out.tareas) {
      fs.mkdirSync(path.dirname(path.resolve(op.salida)), { recursive: true });
      fs.writeFileSync(op.salida, JSON.stringify(out, null, 2) + "\n");
    }
    if (op.json) console.log(JSON.stringify(out, null, 2));
    else if (!out.tareas) {
      console.log("No pasa:");
      for (const e of out.errores) console.log(`- ${e}`);
    } else {
      console.log(`Salida: ${out.fecha_lanzamiento} · faltan ${out.dias_disponibles} días · la cadena más larga dura ${out.dias_cadena_mas_larga}`);
      for (const f of out.tareas) {
        console.log(`${f.critica ? "*" : " "} ${f.id}: ${f.inicio_temprano} → ${f.fin_temprano} · empezar a más tardar ${f.inicio_tardio} · holgura ${f.holgura}`);
      }
      console.log(`Ruta crítica (*): ${out.ruta_critica.join(" → ")}. ${out.nota}`);
      for (const a of out.avisos) console.log(`Aviso (${a.id}): ${a.texto}`);
    }
    return out.pasa ? 0 : 1;
  } catch (e) {
    if (e instanceof ErrorUso) {
      console.error(`Error: ${e.message}`);
      return 2;
    }
    throw e;
  }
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
  process.exitCode = main();
}
