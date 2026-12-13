#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// presupuesto.mjs — reparte el presupuesto mensual de marketing entre canales, calcula cuántos clientes esperar de
// cada uno (si sabes cuánto cuesta conseguir un cliente ahí) y lo compara contra el tope que tus números aguantan
// (`tope_adquisicion` de resultado.json, que calcula la skill cfo). El dinero se calcula en centavos enteros.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Si más del 60 % del presupuesto depende de un solo canal, un cambio de reglas o de precios en ese canal te deja sin
// clientes de un día para otro. 60 % todavía permite apostar fuerte por el canal que mejor funciona.
export const CONCENTRACION = 0.6;
// Las partes deben sumar 1. Se tolera una milésima por redondeos al escribir el JSON a mano (0.333 + 0.333 + 0.334).
export const TOLERANCIA_SUMA = 0.001;
// Fuentes que cuentan como dato real (no como estimado). Las mismas que usa todo el expediente.
const FUENTES_REALES = new Set(["cotizacion", "precio_publico", "recibo", "real"]);

const AYUDA = `presupuesto.mjs — reparte tu presupuesto de marketing y lo compara con lo que puedes pagar por cliente.

Uso:
  node presupuesto.mjs --presupuesto presupuesto.json [--resultado resultado.json] [--numeros numeros.json] [--salida presupuesto-resultado.json] [--json]

presupuesto.json:
  { "presupuesto_mes": 3000, "alcance_mes": 2400, "alcance_fuente": "estimado",
    "canales": [ { "nombre": "volantes en oficinas", "parte": 0.6, "costo_por_cliente": 150, "fuente": "estimado" } ] }
  alcance_mes = personas distintas que verán tu oferta en un mes (o null si no lo sabes todavía).
  costo_por_cliente = lo que cuesta conseguir un cliente en ese canal (null si no lo sabes; 0 si es gratis).

resultado.json es el que deja la skill cfo; de ahí salen tope_adquisicion, ventas_mes_en_plan y la recompra
(compras_por_cliente_3_meses; si tu resultado.json es viejo y no la trae, pasa también --numeros con numeros.json).
tasa_necesaria = ventas_mes_en_plan / (alcance_mes × máx(1, compras_por_cliente_3_meses / 3)), igual que el veredicto.

Salida: 0 = el reparto es válido (puede traer avisos) · 1 = no pasa (partes que no suman 1, montos negativos,
presupuesto 0 con canales pagados) · 2 = error de uso.`;

export class ErrorUso extends Error {}

// Tasa de quienes ven la oferta que tienen que comprar. Si cada cliente compra varias veces en tres meses, una parte
// de las ventas del mes son recompras y hacen falta menos clientes nuevos: se divide entre las compras al mes (mínimo
// 1). En suscripción ventas_mes_en_plan ya son altas (clientes nuevos): la recompra no aplica. Copia idéntica en
// plan-de-negocio/scripts/veredicto.mjs (tests/presupuesto.test.mjs las compara).
export function tasaNecesariaDe(ventasMes, alcance, compras3m, suscripcion) {
  const recompra = suscripcion ? 1 : Math.max(1, (compras3m ?? 0) / 3);
  return ventasMes / (alcance * recompra);
}

const aCentavos = (n) => Math.round(Number(n) * 100);
const deCentavos = (c) => Math.round(c) / 100;
const esNumero = (v) => typeof v === "number" && Number.isFinite(v);

export function calcular(presupuesto, resultado = null, numeros = null) {
  const errores = [];
  const avisos = [];
  if (!presupuesto || typeof presupuesto !== "object") throw new ErrorUso("presupuesto.json no es un objeto.");
  const canales = Array.isArray(presupuesto.canales) ? presupuesto.canales : [];
  if (canales.length === 0) errores.push("No hay canales: agrega al menos uno en «canales».");
  const mes = presupuesto.presupuesto_mes;
  if (!esNumero(mes)) errores.push("«presupuesto_mes» debe ser un número (0 si no hay dinero para anuncios).");
  else if (mes < 0) errores.push("«presupuesto_mes» no puede ser negativo.");

  let suma = 0;
  for (const c of canales) {
    if (!esNumero(c.parte) || c.parte < 0) errores.push(`El canal «${c.nombre ?? "sin nombre"}» necesita «parte» entre 0 y 1.`);
    else suma += c.parte;
    if (c.costo_por_cliente != null && (!esNumero(c.costo_por_cliente) || c.costo_por_cliente < 0)) {
      errores.push(`El canal «${c.nombre ?? "sin nombre"}» tiene un costo por cliente negativo o inválido.`);
    }
  }
  if (canales.length && Math.abs(suma - 1) > TOLERANCIA_SUMA) {
    errores.push(`Las partes suman ${Math.round(suma * 1000) / 1000}, deben sumar 1.`);
  }
  const pagados = canales.filter((c) => esNumero(c.costo_por_cliente) && c.costo_por_cliente > 0 && c.parte > 0);
  if (esNumero(mes) && mes === 0 && pagados.length) {
    errores.push("El presupuesto es 0 pero hay canales que cuestan: pon presupuesto o deja solo canales gratis.");
  }
  if (errores.length) return { pasa: false, errores, avisos: [] };

  const tope = resultado && esNumero(resultado.tope_adquisicion) ? resultado.tope_adquisicion : null;
  const ventasPlan = resultado && esNumero(resultado.ventas_mes_en_plan) ? resultado.ventas_mes_en_plan : null;
  const mesC = aCentavos(mes);

  const salida = canales.map((c) => {
    const montoC = Math.round(mesC * c.parte);
    const costo = esNumero(c.costo_por_cliente) ? c.costo_por_cliente : null;
    // Un canal gratis (costo 0) no da clientes «calculables» con este método: se mide con su propio número.
    const clientes = costo && costo > 0 ? Math.floor(montoC / aCentavos(costo)) : null;
    return {
      nombre: c.nombre ?? null,
      parte: c.parte,
      monto: deCentavos(montoC),
      costo_por_cliente: costo,
      clientes_esperados: clientes,
      fuente: c.fuente ?? "estimado",
      caro: tope != null && costo != null && costo > tope,
    };
  });

  for (const c of salida) {
    if (c.parte > CONCENTRACION) {
      avisos.push({ id: "una_sola_canasta", texto: `«${c.nombre}» se lleva ${Math.round(c.parte * 100)} % del presupuesto: si ese canal cambia sus reglas, te quedas sin clientes.` });
    }
    if (c.caro) {
      avisos.push({ id: "canal_caro", texto: `En «${c.nombre}» un cliente cuesta ${c.costo_por_cliente}, más que tu tope de ${tope}: cada venta de ahí te resta.` });
    }
  }
  const conCosto = salida.filter((c) => c.costo_por_cliente != null);
  if (conCosto.length && conCosto.every((c) => !FUENTES_REALES.has(c.fuente))) {
    avisos.push({ id: "todo_estimado", texto: "Ningún costo por cliente tiene fuente real: tómalo como hipótesis y mídelo en la primera semana." });
  }
  const alcance = esNumero(presupuesto.alcance_mes) && presupuesto.alcance_mes > 0 ? presupuesto.alcance_mes : null;
  if (alcance == null) {
    avisos.push({ id: "falta_alcance", texto: "Falta «alcance_mes» (cuánta gente distinta verá tu oferta al mes). Sin él no se puede dar el veredicto." });
  }
  if (!resultado) {
    avisos.push({ id: "sin_resultado", texto: "Sin resultado.json de cfo no sé tu tope por cliente ni tus ventas en plan." });
  }

  const clientesTotal = salida.reduce((s, c) => s + (c.clientes_esperados ?? 0), 0);
  const compras = numeros && esNumero(numeros.compras_por_cliente_3_meses) ? numeros.compras_por_cliente_3_meses : resultado && esNumero(resultado.compras_por_cliente_3_meses) ? resultado.compras_por_cliente_3_meses : null;
  const susc = !!resultado && (resultado.modelo === "suscripcion" || (resultado.modelo == null && !!resultado.suscripcion));
  const tasa = alcance && ventasPlan != null ? tasaNecesariaDe(ventasPlan, alcance, compras, susc) : null;
  return {
    pasa: true,
    presupuesto_mes: deCentavos(mesC),
    canales: salida,
    clientes_esperados_total: clientesTotal,
    tope_adquisicion: tope,
    ventas_mes_en_plan: ventasPlan,
    alcance_mes: alcance,
    alcance_fuente: alcance ? presupuesto.alcance_fuente ?? "estimado" : null,
    tasa_necesaria: tasa == null ? null : Math.round(tasa * 10000) / 10000,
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
  const op = { presupuesto: null, resultado: null, numeros: null, salida: null, json: false, ayuda: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const valor = () => {
      const v = argv[++i];
      if (v === undefined) throw new ErrorUso(`Falta el valor de ${a}.`);
      return v;
    };
    if (a === "--help" || a === "-h") op.ayuda = true;
    else if (a === "--json") op.json = true;
    else if (a === "--presupuesto") op.presupuesto = valor();
    else if (a === "--resultado") op.resultado = valor();
    else if (a === "--numeros") op.numeros = valor();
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
    if (!op.presupuesto) throw new ErrorUso("Falta --presupuesto. Mira --help.");
    const pres = leerJson(op.presupuesto, "el presupuesto");
    const res = op.resultado ? leerJson(op.resultado, "el resultado de cfo") : null;
    const num = op.numeros ? leerJson(op.numeros, "los números de cfo") : null;
    const out = calcular(pres, res, num);
    if (op.salida && out.pasa) {
      fs.mkdirSync(path.dirname(path.resolve(op.salida)), { recursive: true });
      fs.writeFileSync(op.salida, JSON.stringify(out, null, 2) + "\n");
    }
    if (op.json) console.log(JSON.stringify(out, null, 2));
    else if (!out.pasa) {
      console.log("No pasa:");
      for (const e of out.errores) console.log(`- ${e}`);
    } else {
      console.log(`Presupuesto del mes: ${out.presupuesto_mes}`);
      for (const c of out.canales) {
        const cli = c.clientes_esperados == null ? "s/d clientes" : `${c.clientes_esperados} clientes`;
        console.log(`- ${c.nombre}: ${c.monto} (${Math.round(c.parte * 100)} %) · ${cli} · fuente ${c.fuente}`);
      }
      if (out.tasa_necesaria != null) console.log(`Tasa necesaria: ${(out.tasa_necesaria * 100).toFixed(1)} % de quienes la ven`);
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
