#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// promesas.mjs — revisa textos para clientes contra el léxico de promesas (references/lexico-promesas.json):
// ingresos garantizados, «sin riesgo», frases del panel usadas como testimonio, urgencia, salud y superlativos.
// Lo «prohibido» bloquea; lo de «revisar» se lista para que la persona decida. Sin red.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
// El léxico vive junto a la skill, para que viaje con ella al exportarla.
export const LEXICO = path.join(AQUI, "..", "references", "lexico-promesas.json");
// Gravedades: solo «prohibido» cambia la salida a 1; «revisar» es una pregunta para la persona.
const BLOQUEA = "prohibido";

const AYUDA = `promesas.mjs — revisa promesas peligrosas en textos para clientes (skill oferta).

Uso:
  node promesas.mjs <archivo> [<archivo> ...] [--json]
  node promesas.mjs --texto "Ganancias aseguradas desde el primer mes" [--json]

Categorías que bloquean (prohibido): ingreso_garantizado, sin_riesgo, testimonio_simulado.
Categorías que se listan (revisar): urgencia, salud, superlativo.
Acentos y mayúsculas no cambian el resultado.

Salida: 0 = sin nada prohibido · 1 = hay algo prohibido · 2 = error de uso.`;

class ErrorUso extends Error {}

function leerArgs(argv) {
  const a = { archivos: [] };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === "--help" || t === "-h") a.ayuda = true;
    else if (t === "--json") a.json = true;
    else if (t === "--texto") {
      a.texto = argv[++i];
      if (a.texto === undefined) throw new ErrorUso("a --texto le falta su valor");
    } else if (t.startsWith("--")) throw new ErrorUso(`opción desconocida: ${t}`);
    else a.archivos.push(t);
  }
  return a;
}

// Minúsculas, sin acentos (se conserva la ñ como n: no cambia ninguna expresión del léxico) y espacios juntos.
export function normalizar(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[ \t]+/g, " ");
}

export function cargarLexico(ruta = LEXICO) {
  const lx = JSON.parse(fs.readFileSync(ruta, "utf8"));
  return lx.categorias.map((c) => ({ ...c, regex: c.expresiones.map((e) => new RegExp(e, "g")) }));
}

export function revisarTexto(texto, archivo = "(texto)", lexico = cargarLexico()) {
  const hallazgos = [];
  texto.split(/\r?\n/).forEach((linea, i) => {
    const n = normalizar(linea);
    for (const cat of lexico) {
      for (const rx of cat.regex) {
        rx.lastIndex = 0;
        let m;
        while ((m = rx.exec(n)) !== null) {
          hallazgos.push({ archivo, linea: i + 1, categoria: cat.id, gravedad: cat.gravedad, frase: m[0].trim(), pregunta: cat.pregunta });
          if (m[0].length === 0) rx.lastIndex++;
        }
      }
    }
  });
  // Una misma frase puede caer en dos expresiones de la misma categoría: se deja una.
  const vistos = new Set();
  return hallazgos.filter((h) => {
    const k = `${h.archivo}:${h.linea}:${h.categoria}:${h.frase}`;
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}

export const hayProhibido = (hallazgos) => hallazgos.some((h) => h.gravedad === BLOQUEA);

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
  if (a.texto === undefined && a.archivos.length === 0) {
    console.error("Error de uso: pasa uno o más archivos, o --texto \"…\". Corre con --help.");
    return 2;
  }
  let lexico;
  try {
    lexico = cargarLexico();
  } catch (e) {
    console.error(`No pude leer el léxico (${LEXICO}): ${e.message}`);
    return 2;
  }
  const hallazgos = [];
  if (a.texto !== undefined) hallazgos.push(...revisarTexto(a.texto, "(texto)", lexico));
  for (const f of a.archivos) {
    if (!fs.existsSync(f)) {
      console.error(`Error de uso: no existe ${f}.`);
      return 2;
    }
    hallazgos.push(...revisarTexto(fs.readFileSync(f, "utf8"), f, lexico));
  }
  const bloquea = hayProhibido(hallazgos);
  if (a.json) console.log(JSON.stringify({ pasa: !bloquea, hallazgos }, null, 2));
  else if (!hallazgos.length) console.log("Sin promesas peligrosas.");
  else {
    for (const h of hallazgos) console.log(`${h.archivo}:${h.linea} · ${h.gravedad} · ${h.categoria} · «${h.frase}» · ${h.pregunta}`);
    console.log(bloquea ? "No pasa: hay frases prohibidas." : "Pasa, pero revisa lo marcado.");
  }
  return bloquea ? 1 : 0;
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
