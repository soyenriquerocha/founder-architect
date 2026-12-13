#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// capacidad.mjs — dice si te alcanzan las horas (tuyas y de tu equipo) para lo que planeas vender, en el primer mes
// y en el plan. También calcula cuántas ventas por día aguanta el equipo sin reventar y lo compara con la capacidad
// que pusiste en tus números (resultado.json de la skill cfo).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Nadie rinde el 100 % de sus horas: hay traslados, esperas, clientes que no abren y días malos. Arriba de 80 % de
// ocupación ya no queda aire para nada de eso.
export const OCUPACION_SANA = 0.8;
// Por debajo de 30 % de ocupación en el plan estás pagando (o regalando) horas que no se usan.
export const OCUPACION_BAJA = 0.3;
// Días de una semana: tope natural para «dias_semana».
const DIAS_MAX = 7;

const AYUDA = `capacidad.mjs — ¿te alcanzan las horas para lo que planeas vender?

Uso:
  node capacidad.mjs --capacidad capacidad.json [--resultado resultado.json] [--salida capacidad-resultado.json] [--json]

capacidad.json:
  { "minutos_por_venta": { "producir": 45, "entregar": 20, "administrar": 10 },
    "personas": [ { "nombre": "Ana", "horas_semana": 30 } ],
    "dias_semana": 6, "ventas_dia_mes1": 1, "ventas_dia_plan": 4 }

resultado.json (opcional) es el de la skill cfo: se compara su capacidad_dia con lo que el equipo aguanta.

Avisos: sin_aire (ocupación arriba de ${OCUPACION_SANA * 100} %), no_alcanza (arriba de 100 %), sobra_gente (plan abajo de
${OCUPACION_BAJA * 100} %), capacidad_no_coincide (aguantas menos ventas al día que las que dicen tus números).

Salida: 0 = calculó (puede traer avisos) · 1 = datos inválidos · 2 = error de uso.`;

export class ErrorUso extends Error {}

const esNumero = (v) => typeof v === "number" && Number.isFinite(v);
const r2 = (n) => Math.round(n * 100) / 100;

export function calcular(cap, resultado = null) {
  const errores = [];
  if (!cap || typeof cap !== "object") throw new ErrorUso("capacidad.json no es un objeto.");
  const minutos = cap.minutos_por_venta || {};
  const valores = Object.entries(minutos);
  for (const [k, v] of valores) if (!esNumero(v) || v < 0) errores.push(`«minutos_por_venta.${k}» debe ser un número mayor o igual a 0.`);
  const totalMin = valores.reduce((s, [, v]) => s + (esNumero(v) ? v : 0), 0);
  if (totalMin <= 0) errores.push("Los minutos por venta suman 0: anota cuánto tardas en producir, entregar y administrar cada venta.");
  const personas = Array.isArray(cap.personas) ? cap.personas : [];
  if (personas.length === 0) errores.push("Falta «personas»: quién trabaja y cuántas horas a la semana.");
  for (const p of personas) if (!esNumero(p.horas_semana) || p.horas_semana < 0) errores.push(`«${p.nombre ?? "alguien"}» necesita «horas_semana» mayor o igual a 0.`);
  if (!Number.isInteger(cap.dias_semana) || cap.dias_semana < 1 || cap.dias_semana > DIAS_MAX) errores.push("«dias_semana» debe ser un entero entre 1 y 7.");
  for (const k of ["ventas_dia_mes1", "ventas_dia_plan"]) if (!esNumero(cap[k]) || cap[k] < 0) errores.push(`«${k}» debe ser un número mayor o igual a 0.`);
  if (errores.length) return { pasa: false, errores };

  const disponibles = personas.reduce((s, p) => s + p.horas_semana, 0);
  if (disponibles <= 0) return { pasa: false, errores: ["Las horas disponibles suman 0."] };
  const dias = cap.dias_semana;
  const necesarias = (ventasDia) => (ventasDia * dias * totalMin) / 60;
  const tramo = (ventasDia) => {
    const h = necesarias(ventasDia);
    return { ventas_dia: ventasDia, horas_necesarias: r2(h), ocupacion: r2(h / disponibles) };
  };
  const mes1 = tramo(cap.ventas_dia_mes1);
  const plan = tramo(cap.ventas_dia_plan);
  const sostenibles = (disponibles * OCUPACION_SANA * 60) / (totalMin * dias);

  const avisos = [];
  for (const [nombre, t] of [["el primer mes", mes1], ["el plan", plan]]) {
    const occ = necesarias(t.ventas_dia) / disponibles;
    if (occ > 1) avisos.push({ id: "no_alcanza", tramo: nombre, texto: `En ${nombre} necesitas ${t.horas_necesarias} horas a la semana y tienen ${disponibles}: no alcanza.` });
    else if (occ > OCUPACION_SANA) avisos.push({ id: "sin_aire", tramo: nombre, texto: `En ${nombre} trabajarían al ${Math.round(occ * 100)} % de sus horas: sin aire para traslados ni imprevistos.` });
  }
  if (necesarias(cap.ventas_dia_plan) / disponibles < OCUPACION_BAJA) {
    avisos.push({ id: "sobra_gente", tramo: "el plan", texto: `En el plan solo usan el ${Math.round(plan.ocupacion * 100)} % de sus horas: sobran horas pagadas.` });
  }
  const capDia = resultado && esNumero(resultado.capacidad_dia) ? resultado.capacidad_dia : null;
  if (capDia != null && sostenibles < capDia) {
    avisos.push({ id: "capacidad_no_coincide", texto: `Tus números suponen ${capDia} ventas al día, pero el equipo aguanta ${r2(sostenibles)} sin reventar. Ajusta capacidad_dia en cfo.` });
  }
  return {
    pasa: true,
    minutos_por_venta: totalMin,
    horas_disponibles_semana: disponibles,
    dias_semana: dias,
    mes1,
    plan,
    ventas_dia_sostenibles: r2(sostenibles),
    capacidad_dia_cfo: capDia,
    avisos,
    errores: [],
  };
}

function leerJson(ruta, que) {
  try {
    return JSON.parse(fs.readFileSync(ruta, "utf8"));
  } catch (e) {
    throw new ErrorUso(`No pude leer ${que} (${ruta}): ${e.message}`);
  }
}

function leerArgs(argv) {
  const op = { capacidad: null, resultado: null, salida: null, json: false, ayuda: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const valor = () => {
      const v = argv[++i];
      if (v === undefined) throw new ErrorUso(`Falta el valor de ${a}.`);
      return v;
    };
    if (a === "--help" || a === "-h") op.ayuda = true;
    else if (a === "--json") op.json = true;
    else if (a === "--capacidad") op.capacidad = valor();
    else if (a === "--resultado") op.resultado = valor();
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
    if (!op.capacidad) throw new ErrorUso("Falta --capacidad. Mira --help.");
    const out = calcular(leerJson(op.capacidad, "la capacidad"), op.resultado ? leerJson(op.resultado, "el resultado de cfo") : null);
    if (op.salida && out.pasa) {
      fs.mkdirSync(path.dirname(path.resolve(op.salida)), { recursive: true });
      fs.writeFileSync(op.salida, JSON.stringify(out, null, 2) + "\n");
    }
    if (op.json) console.log(JSON.stringify(out, null, 2));
    else if (!out.pasa) {
      console.log("No pasa:");
      for (const e of out.errores) console.log(`- ${e}`);
    } else {
      console.log(`Horas disponibles: ${out.horas_disponibles_semana} a la semana · ${out.minutos_por_venta} minutos por venta`);
      console.log(`Primer mes: ${out.mes1.horas_necesarias} h necesarias · ocupación ${Math.round(out.mes1.ocupacion * 100)} %`);
      console.log(`Plan: ${out.plan.horas_necesarias} h necesarias · ocupación ${Math.round(out.plan.ocupacion * 100)} %`);
      console.log(`Ventas por día que aguantan sin reventar: ${out.ventas_dia_sostenibles}`);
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
