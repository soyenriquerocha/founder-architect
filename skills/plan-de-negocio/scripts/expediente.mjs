#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// expediente.mjs — lee las carpetas de trabajo/ y dice qué pieza del negocio ya está, cuál falta, cuál quedó vieja
// (porque algo de lo que depende cambió después) y qué sigue. Con «compilar» arma el plan de negocio en Markdown con
// las piezas en orden. Solo lee recibos y archivos de trabajo/; no inventa nada.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// El orden de trabajo en tres etapas: ¿vale la pena? · ¿cierra? · ¿cómo sale?
export const ORDEN = ["junta", "competencia", "panel", "precios", "oferta", "cfo", "marca", "marketing", "operaciones", "lanzamiento", "plan"];

// De qué depende cada pieza. Si una dependencia tiene una versión aprobada con fecha posterior, la pieza quedó vieja.
// Una sola dirección por par, para que «quedó vieja» siempre se pueda apagar rehaciendo la pieza que avisa:
// panel ← oferta: el panel se corre sobre un texto de oferta; si la oferta cambió, lo que dijo el panel ya no aplica.
//   La oferta NO depende del panel: el flujo es panel → oferta → reprueba con el mismo panel, y si se miraran entre sí
//   cada vuelta dejaría vieja a la otra para siempre.
// cfo ← operaciones: cfo usa la capacidad y los costos que mide operaciones; operaciones NO depende de cfo (el flujo es
//   cfo → operaciones → recalcular cfo, y esa última vuelta apaga el aviso).
export const DEPENDE_DE = {
  junta: [],
  competencia: [],
  panel: ["oferta"],
  precios: ["panel", "competencia"],
  oferta: ["junta"],
  cfo: ["precios", "operaciones"],
  marca: [],
  marketing: ["cfo", "panel", "competencia", "oferta"],
  operaciones: [],
  lanzamiento: ["marketing", "operaciones"],
  plan: ORDEN.filter((p) => p !== "plan"),
};

// Qué skill hace cada pieza (las carpetas usan nombres cortos; las skills, el nombre completo).
export const SKILL_DE = {
  junta: "junta", competencia: "competencia", panel: "panel-compradores", precios: "precios", oferta: "oferta",
  cfo: "cfo", marca: "marca", marketing: "marketing", operaciones: "operaciones", lanzamiento: "lanzamiento",
  plan: "plan-de-negocio",
};

// Secciones del plan, en el orden en que se leen. Cada una dice de qué pieza sale y cuál es su archivo principal.
export const SECCIONES = [
  { titulo: "Veredicto", especial: "veredicto" },
  { titulo: "El negocio en una página", especial: "negocio" },
  { titulo: "Lo que dijo la junta", pieza: "junta", archivo: "acta.md" },
  { titulo: "Competencia", pieza: "competencia", archivo: "competencia.md" },
  { titulo: "Compradores (simulado)", pieza: "panel", archivo: "resumen.md" },
  { titulo: "Precio", pieza: "precios", archivo: "precios.md" },
  { titulo: "Oferta", pieza: "oferta", archivo: "paquete.md" },
  { titulo: "Números", pieza: "cfo", archivo: "nota-cfo.md" },
  { titulo: "Marca", pieza: "marca", archivo: "marca.md" },
  { titulo: "Marketing", pieza: "marketing", archivo: "marketing.md" },
  { titulo: "Operaciones", pieza: "operaciones", archivo: "operaciones.md" },
  { titulo: "Lanzamiento", pieza: "lanzamiento", archivo: "lanzamiento.md" },
  { titulo: "Lo que falta", especial: "falta" },
];

// Nombre de carpeta: AAAA-MM-DD-<pieza> y, si es la segunda del mismo día, -2, -3…
const CARPETA = /^(\d{4}-\d{2}-\d{2})-([a-z][a-z-]*?)(?:-(\d+))?$/;
// Frases fijas del veredicto. Son las únicas tres que puede llevar un plan.
const FRASES = { cierran: "Los números cierran", asi_no_cierran: "Así no cierran", faltan_datos: "Faltan datos" };

const AYUDA = `expediente.mjs — qué piezas de tu negocio están, cuáles faltan, cuáles quedaron viejas, y el plan compilado.

Uso:
  node expediente.mjs estado --trabajo trabajo [--hoy AAAA-MM-DD] [--json]
  node expediente.mjs compilar --trabajo trabajo --salida trabajo/AAAA-MM-DD-plan/plan.md [--titulo "…"]
                               [--negocio memoria/negocio.md] [--veredicto veredicto.json] [--json]

estado    Recorre trabajo/*/recibo.md (lee «Fecha:» y «Estado:»). Por pieza toma la aprobada más reciente o, si no hay,
          el borrador más reciente. «vieja» = algo de lo que depende tiene una aprobada con fecha posterior.
compilar  Arma plan.md con 13 secciones en orden; de cada pieza quita su título principal, baja un nivel los
          demás y marca (borrador) o
          (quedó vieja). Si no le pasas --negocio ni --veredicto, los busca en memoria/negocio.md y junto a --salida.

Piezas: ${ORDEN.join(", ")}.
Salida: 0 = bien · 1 = no encontré la carpeta de trabajo · 2 = error de uso.`;

export class ErrorUso extends Error {}

export function leerRecibo(texto) {
  // «Fecha:» y «Estado:» pueden venir en negritas de Markdown (**Estado:** aprobado): los asteriscos se saltan.
  const fecha = /Fecha:\s*\**\s*(\d{4}-\d{2}-\d{2})/.exec(texto)?.[1] ?? null;
  const est = /Estado:\s*\**\s*([a-záéíóú]+)/i.exec(texto)?.[1]?.toLowerCase() ?? null;
  const estado = est && est.startsWith("aprobad") ? "aprobado" : est && est.startsWith("descartad") ? "descartado" : "borrador";
  return { fecha, estado };
}

// Lista todas las carpetas reconocidas de trabajo/ con su pieza, fecha, estado y orden dentro del día.
export function leerCarpetas(trabajo) {
  if (!fs.existsSync(trabajo) || !fs.statSync(trabajo).isDirectory()) return null;
  const salida = [];
  for (const nombre of fs.readdirSync(trabajo).sort()) {
    const m = CARPETA.exec(nombre);
    if (!m) continue;
    const pieza = m[2];
    if (!ORDEN.includes(pieza)) continue;
    const dir = path.join(trabajo, nombre);
    if (!fs.statSync(dir).isDirectory()) continue;
    const recibo = path.join(dir, "recibo.md");
    if (!fs.existsSync(recibo)) continue;
    const r = leerRecibo(fs.readFileSync(recibo, "utf8"));
    salida.push({ pieza, carpeta: nombre, dir, fecha: r.fecha ?? m[1], estado: r.estado, vuelta: Number(m[3] ?? 1) });
  }
  return salida;
}

const masNueva = (a, b) => (a.fecha !== b.fecha ? (a.fecha > b.fecha ? a : b) : a.vuelta >= b.vuelta ? a : b);

// La versión que manda de una pieza: la aprobada más reciente; si no hay, el borrador más reciente. Las descartadas no.
export function elegir(carpetas, pieza) {
  const de = carpetas.filter((c) => c.pieza === pieza && c.estado !== "descartado");
  const aprobadas = de.filter((c) => c.estado === "aprobado");
  const pool = aprobadas.length ? aprobadas : de;
  return pool.length ? pool.reduce(masNueva) : null;
}

function ultimaAprobada(carpetas, pieza) {
  const ap = carpetas.filter((c) => c.pieza === pieza && c.estado === "aprobado");
  return ap.length ? ap.reduce(masNueva) : null;
}

export function estado(trabajo) {
  const carpetas = leerCarpetas(trabajo);
  if (carpetas === null) return null;
  const piezas = ORDEN.map((pieza) => {
    const e = elegir(carpetas, pieza);
    if (!e) return { pieza, skill: SKILL_DE[pieza], estado: "falta", fecha: null, carpeta: null, vieja: false, por: [] };
    // Fechas iguales no la vuelven vieja: solo una aprobada estrictamente posterior.
    const por = DEPENDE_DE[pieza].filter((d) => {
      const ap = ultimaAprobada(carpetas, d);
      return ap && ap.fecha > e.fecha;
    });
    return { pieza, skill: SKILL_DE[pieza], estado: e.estado === "aprobado" ? "aprobada" : "borrador", fecha: e.fecha, carpeta: e.carpeta, vieja: por.length > 0, por };
  });
  const sig = piezas.find((p) => p.estado === "falta" || p.vieja) ?? null;
  return { trabajo, piezas, siguiente: sig ? { pieza: sig.pieza, skill: sig.skill, motivo: sig.estado === "falta" ? "falta" : "vieja" } : null };
}

// Baja un nivel los títulos de Markdown (# → ##), sin tocar lo que está dentro de bloques de código.
export function bajarTitulos(md) {
  let enCodigo = false;
  return md
    .split("\n")
    .map((l) => {
      if (/^\s*(```|~~~)/.test(l)) enCodigo = !enCodigo;
      if (enCodigo) return l;
      const m = /^(#{1,6})(\s.*)$/.exec(l);
      if (!m) return l;
      return (m[1].length < 6 ? m[1] + "#" : m[1]) + m[2];
    })
    .join("\n");
}

// El título principal (# …) de una pieza sobra dentro del plan: la sección ya lo nombra. Se quita y lo demás baja
// un nivel, así los subtítulos de la pieza quedan debajo del título de su sección.
export function cuerpoDePieza(md) {
  const lineas = md.trim().split("\n");
  if (/^#\s/.test(lineas[0] ?? "")) lineas.shift();
  return bajarTitulos(lineas.join("\n").trim());
}

function tituloDesdeNegocio(ruta) {
  if (!ruta || !fs.existsSync(ruta)) return null;
  const primera = fs.readFileSync(ruta, "utf8").split("\n").find((l) => l.trim()) ?? "";
  const limpio = primera.replace(/^#+\s*/, "").replace(/^El negocio de\s+/i, "").trim();
  return limpio || null;
}

function seccionVeredicto(rutaVeredicto) {
  if (!rutaVeredicto || !fs.existsSync(rutaVeredicto)) return "[FALTA: corre veredicto.mjs antes de compilar]";
  let v;
  try {
    v = JSON.parse(fs.readFileSync(rutaVeredicto, "utf8"));
  } catch {
    return "[FALTA: veredicto.json no se pudo leer]";
  }
  const frase = Object.values(FRASES).includes(v.frase) ? v.frase : FRASES[v.veredicto] ?? "[FALTA: veredicto sin frase válida]";
  const lineas = [`**${frase}.**`];
  // Las alertas van pegadas a la frase: «solo_simulado» primero, con su texto literal (regla 3 de la skill), y luego
  // el resto (sin sueldo del dueño, demanda no concluyente, pieza vieja…). Así el plan no dice «cierran» a secas.
  const alertas = Array.isArray(v.alertas) ? v.alertas : [];
  const simulado = alertas.find((a) => a?.id === "solo_simulado");
  if (simulado) lineas.push("", `*${simulado.texto ?? "En papel; falta la prueba con dinero real."}*`);
  const otras = alertas.filter((a) => a && a.id !== "solo_simulado");
  if (otras.length) {
    lineas.push("");
    for (const a of otras) lineas.push(`> Aviso (${a.id}): ${a.texto ?? ""}`);
  }
  lineas.push("");
  for (const r of v.revisiones ?? []) lineas.push(`- ${r.estado === "pasa" ? "Pasa" : r.estado === "no_pasa" ? "No pasa" : "Sin dato"} · ${r.texto ?? r.id}`);
  for (const f of v.faltan ?? []) lineas.push(`- Falta: ${f.texto ?? f.id} (skill ${f.skill})`);
  return lineas.join("\n");
}

export function compilar({ trabajo, salida, titulo = null, negocio = null, veredicto = null }) {
  const est = estado(trabajo);
  if (!est) return null;
  const rutaNegocio = negocio ?? path.join(path.dirname(path.resolve(trabajo)), "memoria", "negocio.md");
  const rutaVeredicto = veredicto ?? (salida ? path.join(path.dirname(path.resolve(salida)), "veredicto.json") : null);
  const nombre = titulo ?? tituloDesdeNegocio(rutaNegocio);
  const carpetas = leerCarpetas(trabajo);
  const partes = [`# Plan de negocio${nombre ? ` · ${nombre}` : ""}`, ""];
  const faltan = [];
  SECCIONES.forEach((s, i) => {
    const n = i + 1;
    if (s.especial === "veredicto") {
      partes.push(`## ${n}. ${s.titulo}`, "", seccionVeredicto(rutaVeredicto), "");
      return;
    }
    if (s.especial === "negocio") {
      const cuerpo = fs.existsSync(rutaNegocio) ? cuerpoDePieza(fs.readFileSync(rutaNegocio, "utf8")) : "[FALTA: memoria/negocio.md (lo deja la skill empezar)]";
      partes.push(`## ${n}. ${s.titulo}`, "", cuerpo, "");
      return;
    }
    if (s.especial === "falta") {
      const viejas = est.piezas.filter((p) => p.vieja && p.pieza !== "plan");
      const lineas = [];
      for (const f of faltan) lineas.push(`- Falta ${f.titulo.toLowerCase()}: se hace con la skill ${f.skill}.`);
      for (const v of viejas) lineas.push(`- Quedó vieja la pieza ${v.pieza} (cambió después: ${v.por.join(", ")}): vuelve a correr ${v.skill}.`);
      partes.push(`## ${n}. ${s.titulo}`, "", lineas.length ? lineas.join("\n") : "Nada: todas las piezas están y ninguna quedó vieja.", "");
      return;
    }
    const p = est.piezas.find((x) => x.pieza === s.pieza);
    const elegida = elegir(carpetas, s.pieza);
    const archivo = elegida ? path.join(elegida.dir, s.archivo) : null;
    if (!elegida || !fs.existsSync(archivo)) {
      faltan.push({ titulo: s.titulo, skill: SKILL_DE[s.pieza] });
      partes.push(`## ${n}. ${s.titulo}`, "", `[FALTA: ${s.archivo} · skill ${SKILL_DE[s.pieza]}]`, "");
      return;
    }
    const marcas = [];
    if (p.estado === "borrador") marcas.push("(borrador)");
    if (p.vieja) marcas.push("(quedó vieja)");
    const cuerpo = cuerpoDePieza(fs.readFileSync(archivo, "utf8"));
    partes.push(`## ${n}. ${s.titulo}${marcas.length ? " " + marcas.join(" ") : ""}`, "", `Fuente: trabajo/${elegida.carpeta}/${s.archivo} (${elegida.fecha})`, "", cuerpo, "");
  });
  const md = partes.join("\n").replace(/\n{3,}/g, "\n\n");
  return { md, faltan: faltan.map((f) => f.skill), estado: est };
}

function leerArgs(argv) {
  const op = { cmd: null, trabajo: null, salida: null, titulo: null, negocio: null, veredicto: null, hoy: null, json: false, ayuda: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const valor = () => {
      const v = argv[++i];
      if (v === undefined) throw new ErrorUso(`Falta el valor de ${a}.`);
      return v;
    };
    if (a === "--help" || a === "-h") op.ayuda = true;
    else if (a === "--json") op.json = true;
    else if (a === "--trabajo") op.trabajo = valor();
    else if (a === "--salida") op.salida = valor();
    else if (a === "--titulo") op.titulo = valor();
    else if (a === "--negocio") op.negocio = valor();
    else if (a === "--veredicto") op.veredicto = valor();
    else if (a === "--hoy") op.hoy = valor();
    else if (a.startsWith("-")) throw new ErrorUso(`Opción desconocida: ${a}`);
    else if (!op.cmd) op.cmd = a;
    else throw new ErrorUso(`Sobra «${a}».`);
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
    if (op.cmd !== "estado" && op.cmd !== "compilar") throw new ErrorUso("Usa «estado» o «compilar». Mira --help.");
    if (!op.trabajo) throw new ErrorUso("Falta --trabajo (la carpeta trabajo/ del proyecto).");
    if (op.hoy && !/^\d{4}-\d{2}-\d{2}$/.test(op.hoy)) throw new ErrorUso("--hoy debe ser AAAA-MM-DD.");
    if (op.cmd === "estado") {
      const est = estado(op.trabajo);
      if (!est) {
        console.error(`No encontré la carpeta ${op.trabajo}.`);
        return 1;
      }
      if (op.hoy) est.hoy = op.hoy;
      if (op.json) console.log(JSON.stringify(est, null, 2));
      else {
        console.log("| Pieza | Estado | Fecha | Skill |\n|---|---|---|---|");
        for (const p of est.piezas) {
          const e = p.estado + (p.vieja ? ` · quedó vieja (${p.por.join(", ")})` : "");
          console.log(`| ${p.pieza} | ${e} | ${p.fecha ?? "—"} | ${p.skill} |`);
        }
        console.log(est.siguiente ? `Sigue: ${est.siguiente.skill} (${est.siguiente.motivo}).` : "Sigue: nada pendiente.");
      }
      return 0;
    }
    if (!op.salida) throw new ErrorUso("Falta --salida (dónde escribir plan.md).");
    const res = compilar({ trabajo: op.trabajo, salida: op.salida, titulo: op.titulo, negocio: op.negocio, veredicto: op.veredicto });
    if (!res) {
      console.error(`No encontré la carpeta ${op.trabajo}.`);
      return 1;
    }
    fs.mkdirSync(path.dirname(path.resolve(op.salida)), { recursive: true });
    fs.writeFileSync(op.salida, res.md.trimEnd() + "\n");
    if (op.json) console.log(JSON.stringify({ salida: op.salida, faltan: res.faltan }, null, 2));
    else console.log(`Escribí ${op.salida}.${res.faltan.length ? ` Faltan: ${res.faltan.join(", ")}.` : " No falta ninguna pieza."}`);
    return 0;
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
