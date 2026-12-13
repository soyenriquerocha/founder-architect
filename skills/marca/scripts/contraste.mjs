#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// contraste.mjs — comprueba que cada par de colores (texto sobre fondo) se lea bien. Usa la luminancia relativa y la
// razón de contraste tal como las define el estándar público WCAG 2 (Pautas de Accesibilidad para el Contenido Web).
// No inventa colores: solo mide los que le pasas.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Umbrales del nivel AA de WCAG 2. No son nuestros: son los del estándar, y por eso no se ajustan.
// 4.5 para texto normal; 3 para texto grande (unos 24 px, o 19 px en negritas), que se lee con menos contraste.
export const MIN_TEXTO = 4.5;
export const MIN_TEXTO_GRANDE = 3;
// Usos que acepta un par: «texto» exige 4.5; «grande» exige 3; «decorativo» (una línea, un fondo) se mide pero no
// hace fallar la revisión, porque nadie tiene que leerlo.
const USOS = new Set(["texto", "grande", "decorativo"]);

const AYUDA = `contraste.mjs — mide el contraste de tus pares de colores (texto sobre fondo), según WCAG 2.

Uso:
  node contraste.mjs --pares "#1A1A1A:#FFFFFF,#C75F0E:#FFFFFF:grande" [--salida contraste.json] [--json]
  node contraste.mjs --paleta paleta.json [--salida contraste.json] [--json]

Cada par es TEXTO:FONDO y, si quieres, :USO al final. USO puede ser:
  texto       (por defecto) necesita 4.5 o más
  grande      texto grande (títulos, letreros): necesita 3 o más
  decorativo  se mide, pero no hace fallar la revisión
Acepta #abc y #aabbcc.

paleta.json: { "pares": [ { "nombre": "botón", "texto": "#FFFFFF", "fondo": "#C75F0E", "uso": "texto" } ] }

Salida: 0 = todos los pares de texto pasan · 1 = alguno no pasa · 2 = error de uso.`;

export class ErrorUso extends Error {}

// Convierte #abc o #aabbcc a [r, g, b] en 0–255. Cualquier otra cosa es error de uso.
export function hexARgb(hex) {
  const limpio = String(hex).trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(limpio)) {
    throw new ErrorUso(`«${hex}» no es un color hex válido (usa #abc o #aabbcc).`);
  }
  const largo = limpio.length === 3 ? limpio.split("").map((c) => c + c).join("") : limpio;
  return [0, 2, 4].map((i) => parseInt(largo.slice(i, i + 2), 16));
}

// Luminancia relativa de WCAG 2: cada canal se pasa de sRGB a lineal y se pondera. Los coeficientes y el corte
// 0.03928 son los de la definición pública del estándar.
export function luminancia(hex) {
  const [r, g, b] = hexARgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Razón de contraste: (la más clara + 0.05) / (la más oscura + 0.05). Va de 1 (iguales) a 21 (negro y blanco).
export function razon(a, b) {
  const la = luminancia(a);
  const lb = luminancia(b);
  const [claro, oscuro] = la >= lb ? [la, lb] : [lb, la];
  return (claro + 0.05) / (oscuro + 0.05);
}

export function medirPar({ nombre = null, texto, fondo, uso = "texto" }) {
  if (!USOS.has(uso)) throw new ErrorUso(`Uso «${uso}» no existe. Usa texto, grande o decorativo.`);
  const r = razon(texto, fondo);
  const pasaTexto = r >= MIN_TEXTO;
  const pasaGrande = r >= MIN_TEXTO_GRANDE;
  const pasa = uso === "texto" ? pasaTexto : uso === "grande" ? pasaGrande : true;
  return {
    nombre,
    texto: normalizar(texto),
    fondo: normalizar(fondo),
    uso,
    razon: Math.round(r * 100) / 100,
    pasa_texto: pasaTexto,
    pasa_texto_grande: pasaGrande,
    pasa,
  };
}

function normalizar(hex) {
  return "#" + hexARgb(hex).map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function leerPares(texto) {
  return String(texto)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const partes = s.split(":").map((p) => p.trim());
      if (partes.length < 2 || partes.length > 3) throw new ErrorUso(`El par «${s}» debe ser TEXTO:FONDO o TEXTO:FONDO:USO.`);
      return { texto: partes[0], fondo: partes[1], uso: partes[2] || "texto" };
    });
}

export function revisar(pares) {
  if (!Array.isArray(pares) || pares.length === 0) throw new ErrorUso("No hay pares que medir.");
  const medidos = pares.map(medirPar);
  return { estandar: "WCAG 2 · nivel AA", pares: medidos, pasa_todo: medidos.every((p) => p.pasa) };
}

function leerArgs(argv) {
  const op = { pares: null, paleta: null, salida: null, json: false, ayuda: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const valor = () => {
      const v = argv[++i];
      if (v === undefined) throw new ErrorUso(`Falta el valor de ${a}.`);
      return v;
    };
    if (a === "--help" || a === "-h") op.ayuda = true;
    else if (a === "--json") op.json = true;
    else if (a === "--pares") op.pares = valor();
    else if (a === "--paleta") op.paleta = valor();
    else if (a === "--salida") op.salida = valor();
    else throw new ErrorUso(`Opción desconocida: ${a}`);
  }
  return op;
}

export function main(argv = process.argv.slice(2)) {
  let op;
  try {
    op = leerArgs(argv);
    if (op.ayuda) {
      console.log(AYUDA);
      return 0;
    }
    let pares;
    if (op.pares) pares = leerPares(op.pares);
    else if (op.paleta) {
      let datos;
      try {
        datos = JSON.parse(fs.readFileSync(op.paleta, "utf8"));
      } catch (e) {
        throw new ErrorUso(`No pude leer ${op.paleta}: ${e.message}`);
      }
      pares = Array.isArray(datos) ? datos : datos.pares;
    } else throw new ErrorUso("Pasa --pares o --paleta. Mira --help.");
    const res = revisar(pares);
    if (op.salida) {
      fs.mkdirSync(path.dirname(path.resolve(op.salida)), { recursive: true });
      fs.writeFileSync(op.salida, JSON.stringify(res, null, 2) + "\n");
    }
    if (op.json) console.log(JSON.stringify(res, null, 2));
    else {
      for (const p of res.pares) {
        const marca = p.pasa ? "pasa" : "NO PASA";
        console.log(`${p.texto} sobre ${p.fondo} · ${p.uso} · ${p.razon.toFixed(2)}:1 · ${marca}`);
      }
      console.log(res.pasa_todo ? "Todos los pares se leen bien." : "Hay pares que no se leen bien: oscurece el texto o aclara el fondo.");
    }
    return res.pasa_todo ? 0 : 1;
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
