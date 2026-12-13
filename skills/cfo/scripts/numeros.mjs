#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// numeros.mjs — las cuentas de un negocio, sin opinión: lo que deja cada venta, el punto de equilibrio, la caja mes a
// mes, cuánto dinero hace falta aguantar, el mes en que se recupera lo invertido y cuánto aguanta cada variable antes
// de que deje de cerrar. Todo el dinero se calcula en centavos enteros. Sin red. Solo librería estándar.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------------------------------------------------------
// Constantes (cada una con su porqué)
// ---------------------------------------------------------------------------------------------------------------
// 18 meses cubren un arranque lento y una vuelta completa del año; más allá, para un negocio nuevo es ficción.
export const HORIZONTE_MESES = 18;
// Límites de --meses: con menos de 6 no se ve ni el arranque; con más de 36 los supuestos ya no significan nada.
const MESES_MIN = 6;
const MESES_MAX = 36;
// Si un 15 % de mala suerte en una sola variable te deja sin recuperar, eso se avisa.
export const COLCHON_DELGADO = 0.15;
// Si más del 40 % de tus costos son estimados, el resultado es un borrador, no una cuenta.
export const TOPE_ESTIMADOS = 0.4;
// Gastar en conseguir un cliente todo lo que deja no paga los fijos; la mitad es el tope.
export const PARTE_PARA_ADQUIRIR = 0.5;
// La bisección busca hasta +500 % de cambio y se afina a una centésima de punto porcentual.
const LIMITE_BISECCION = 5.0;
const TOLERANCIA = 0.0001;
// Reglas de pulgar muy usadas en suscripciones (no son ley y así se dice): lo que deja un cliente en su vida debería
// ser al menos 3 veces lo que costó conseguirlo, y ese costo debería recuperarse en 12 meses o menos.
export const VALOR_DE_VIDA_MIN = 3;
export const CLIENTE_MESES_MAX = 12;
// Tolerancia para que la mezcla de productos sume 1 (redondeos de quien escribe 0.333 + 0.333 + 0.334).
const TOLERANCIA_MEZCLA = 0.001;
// Fuentes aceptadas para cada costo, de más a menos confiable.
const FUENTES = ["cotizacion", "precio_publico", "recibo", "estimado"];
// Un costo con fecha de hace más de 180 días se avisa: en seis meses los proveedores y las tarifas suelen moverse, y
// con inflación de un dígito al mes un precio de hace medio año ya no es el de hoy.
export const DIAS_COSTO_VIEJO = 180;

const AYUDA = `numeros.mjs — las cuentas de tu negocio (skill cfo).

Uso:
  node numeros.mjs --entrada numeros.json [--salida resultado.json] [--csv meses.csv] [--meses 18]
                   [--si clave=valor ...] [--hoy AAAA-MM-DD] [--json]

Opciones:
  --entrada <json>   Tus datos (formato en references/numeros-json.md). Obligatorio.
  --salida <json>    Dónde escribir resultado.json.
  --csv <archivo>    Dónde escribir la tabla mes a mes.
  --meses <n>        Horizonte, de ${MESES_MIN} a ${MESES_MAX} (por omisión ${HORIZONTE_MESES}).
  --si <cambio>      Prueba un cambio sin tocar tu archivo. Se puede repetir:
                     precio=520 · precio=-7% · precio[Nombre]=600 · ventas=-25% · costos=+12% · costos=+35
                     fijos=+10% · sueldo=15000 · capacidad=6
  --hoy <fecha>      Fija la fecha de «generado» (para pruebas).
  --json             Imprime el resultado completo como JSON.
  --help             Esta ayuda.

Salida: 0 = calculó (las alertas no cambian esto) · 1 = datos inválidos · 2 = error de uso.
No es asesoría financiera ni fiscal.`;

// ---------------------------------------------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------------------------------------------
class ErrorUso extends Error {}
class ErrorDatos extends Error {}

const aCentavos = (n) => Math.round(Number(n) * 100);
const aPesos = (c) => Math.round(c) / 100;
const r3 = (x) => (x === null || x === undefined || !Number.isFinite(x) ? null : Math.round(x * 1000) / 1000);
const r2 = (x) => (x === null || !Number.isFinite(x) ? null : Math.round(x * 100) / 100);
const esNum = (x) => typeof x === "number" && Number.isFinite(x);
const copia = (o) => JSON.parse(JSON.stringify(o));
// Fecha del día en la zona horaria de la computadora (toISOString daría la de Londres: de noche en LATAM, mañana).
export function fechaLocal(f = new Date()) {
  const dos = (n) => String(n).padStart(2, "0");
  return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
}

function leerArgs(argv) {
  const a = { si: [] };
  const conValor = new Set(["--entrada", "--salida", "--csv", "--meses", "--si", "--hoy"]);
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === "--help" || t === "-h") a.ayuda = true;
    else if (t === "--json") a.json = true;
    else if (conValor.has(t)) {
      const v = argv[++i];
      if (v === undefined) throw new ErrorUso(`a ${t} le falta su valor`);
      if (t === "--si") a.si.push(v);
      else a[t.slice(2)] = v;
    } else throw new ErrorUso(`opción desconocida: ${t}`);
  }
  return a;
}

// ---------------------------------------------------------------------------------------------------------------
// Validación
// ---------------------------------------------------------------------------------------------------------------
function revisarRenglon(r, donde, errores) {
  if (!r || typeof r !== "object") return errores.push(`${donde}: no es un renglón válido`);
  if (!esNum(r.monto) || r.monto < 0) errores.push(`${donde} («${r.concepto ?? "?"}»): el monto debe ser un número ≥ 0`);
  if (!FUENTES.includes(r.fuente)) errores.push(`${donde} («${r.concepto ?? "?"}»): fuente debe ser una de ${FUENTES.join(", ")}`);
}

export function validar(d, meses = HORIZONTE_MESES) {
  const e = [];
  if (!d || typeof d !== "object") return ["el archivo no es un objeto JSON"];
  if (!["unidad", "suscripcion"].includes(d.modelo)) e.push("modelo debe ser «unidad» o «suscripcion»");
  if (typeof d.precios_incluyen_iva !== "boolean") e.push("precios_incluyen_iva debe ser true o false");
  if (!esNum(d.iva) || d.iva < 0 || d.iva >= 1) e.push("iva debe ser una fracción entre 0 y 1 (0.16, no 16)");
  if (!Array.isArray(d.productos) || d.productos.length === 0) e.push("productos: hace falta al menos uno");
  else {
    let suma = 0;
    d.productos.forEach((p, i) => {
      const n = `productos[${i}]`;
      if (!p.nombre) e.push(`${n}: falta nombre`);
      if (!esNum(p.precio) || p.precio <= 0) e.push(`${n}: precio debe ser > 0`);
      if (!esNum(p.mezcla) || p.mezcla < 0 || p.mezcla > 1) e.push(`${n}: mezcla debe estar entre 0 y 1`);
      else suma += p.mezcla;
      if (!Array.isArray(p.costos_variables)) e.push(`${n}: costos_variables debe ser una lista (puede ir vacía)`);
      else p.costos_variables.forEach((c, j) => revisarRenglon(c, `${n}.costos_variables[${j}]`, e));
    });
    if (Math.abs(suma - 1) > TOLERANCIA_MEZCLA) e.push(`la mezcla de productos suma ${r3(suma)} y debe sumar 1`);
  }
  const cc = d.comision_cobro;
  if (cc !== null && cc !== undefined) {
    if (!esNum(cc.porcentaje) || cc.porcentaje < 0 || cc.porcentaje >= 1) e.push("comision_cobro.porcentaje debe ser una fracción entre 0 y 1");
    if (cc.fijo !== undefined && (!esNum(cc.fijo) || cc.fijo < 0)) e.push("comision_cobro.fijo debe ser ≥ 0");
  }
  if (!Array.isArray(d.costos_fijos_mes)) e.push("costos_fijos_mes debe ser una lista");
  else d.costos_fijos_mes.forEach((c, j) => revisarRenglon(c, `costos_fijos_mes[${j}]`, e));
  if (!esNum(d.sueldo_dueno_mes) || d.sueldo_dueno_mes < 0) e.push("falta sueldo_dueno_mes (escribe 0 si de verdad no te pagas)");
  if (!Array.isArray(d.inversion_inicial)) e.push("inversion_inicial debe ser una lista (puede ir vacía)");
  else d.inversion_inicial.forEach((c, j) => revisarRenglon(c, `inversion_inicial[${j}]`, e));
  if (!esNum(d.caja_disponible) || d.caja_disponible < 0) e.push("caja_disponible debe ser un número ≥ 0");
  if (!esNum(d.dias_operacion_mes) || d.dias_operacion_mes <= 0 || d.dias_operacion_mes > 31) e.push("dias_operacion_mes debe estar entre 1 y 31");
  if (!esNum(d.capacidad_dia) || d.capacidad_dia <= 0) e.push("capacidad_dia debe ser > 0");
  if (d.modelo === "unidad") {
    if (!Array.isArray(d.ventas_dia_por_mes) || d.ventas_dia_por_mes.some((v) => !esNum(v) || v < 0))
      e.push("ventas_dia_por_mes debe ser una lista de números ≥ 0");
    else if (d.ventas_dia_por_mes.length < meses)
      e.push(`ventas_dia_por_mes trae ${d.ventas_dia_por_mes.length} meses y el horizonte es de ${meses}`);
  }
  if (d.modelo === "suscripcion") {
    const s = d.suscripcion;
    if (!s || typeof s !== "object") e.push("en modelo suscripcion hace falta el bloque «suscripcion»");
    else {
      if (!Array.isArray(s.altas_por_mes) || s.altas_por_mes.some((v) => !esNum(v) || v < 0))
        e.push("suscripcion.altas_por_mes debe ser una lista de números ≥ 0");
      else if (s.altas_por_mes.length < meses) e.push(`suscripcion.altas_por_mes trae ${s.altas_por_mes.length} meses y el horizonte es de ${meses}`);
      if (!esNum(s.cancelacion_mensual) || s.cancelacion_mensual <= 0 || s.cancelacion_mensual > 1)
        e.push("suscripcion.cancelacion_mensual debe ser una fracción mayor que 0 y hasta 1");
      if (!esNum(s.costo_adquisicion) || s.costo_adquisicion < 0) e.push("suscripcion.costo_adquisicion debe ser ≥ 0");
    }
  }
  if (d.estacionalidad !== null && d.estacionalidad !== undefined) {
    if (!Array.isArray(d.estacionalidad) || d.estacionalidad.length !== 12 || d.estacionalidad.some((v) => !esNum(v) || v < 0))
      e.push("estacionalidad debe traer 12 multiplicadores (enero a diciembre)");
    if (!Number.isInteger(d.mes_inicio) || d.mes_inicio < 1 || d.mes_inicio > 12)
      e.push("con estacionalidad, mes_inicio (1 a 12) es obligatorio");
  }
  if (d.compras_por_cliente_3_meses !== null && d.compras_por_cliente_3_meses !== undefined &&
      (!esNum(d.compras_por_cliente_3_meses) || d.compras_por_cliente_3_meses <= 0))
    e.push("compras_por_cliente_3_meses debe ser > 0 o null");
  return e;
}

// ---------------------------------------------------------------------------------------------------------------
// --si: cambios hipotéticos (nunca tocan el archivo)
// ---------------------------------------------------------------------------------------------------------------
function leerCambio(valor) {
  const t = String(valor).trim();
  // «45.000» o «1,200»: en medio continente el punto agrupa miles y Number() leería 45. Se rechaza con la forma sugerida
  // (la misma regla que montos.mjs en modo estricto: con tres dígitos después del separador ya no es un decimal).
  const miles = /^([+-]?)(\d{1,3}(?:[.,]\d{3})+)(?:([.,])(\d{1,2}))?(%?)$/.exec(t);
  if (miles) {
    const sugerido = `${miles[1]}${miles[2].replace(/[.,]/g, "")}${miles[4] ? `.${miles[4]}` : ""}${miles[5]}`;
    throw new ErrorUso(`«${t}» en --si trae separador de miles y se puede leer de dos maneras; escríbelo sin separador: ${sugerido}`);
  }
  const m = /^([+-]?\d+(?:[.,]\d+)?)(%?)$/.exec(t);
  if (!m) throw new ErrorUso(`valor no válido en --si: «${valor}» (escribe solo el número, por ejemplo 45000, 539.50, -7% o +35)`);
  m[1] = m[1].replace(",", ".");
  return { numero: Number(m[1]), porcentaje: m[2] === "%", relativo: /^[+-]/.test(String(valor).trim()) };
}

export function aplicarSi(datos, cambios) {
  const d = copia(datos);
  for (const c of cambios) {
    const m = /^(precio|ventas|costos|fijos|sueldo|capacidad)(?:\[([^\]]+)\])?=(.+)$/.exec(c);
    if (!m) throw new ErrorUso(`--si no entendido: «${c}». Ejemplos: precio=-7%, costos=+35, sueldo=15000`);
    const [, clave, producto, crudo] = m;
    const v = leerCambio(crudo);
    const mover = (actual) => {
      if (v.porcentaje) return actual * (1 + v.numero / 100);
      if (v.relativo) return actual + v.numero;
      return v.numero;
    };
    if (clave === "precio") {
      const lista = producto ? d.productos.filter((p) => p.nombre === producto) : d.productos;
      if (producto && lista.length === 0) throw new ErrorUso(`no hay un producto llamado «${producto}»`);
      for (const p of lista) p.precio = mover(p.precio);
    } else if (clave === "ventas") {
      if (!v.porcentaje) throw new ErrorUso("ventas solo acepta porcentaje, por ejemplo ventas=-25%");
      const f = 1 + v.numero / 100;
      if (d.modelo === "suscripcion") d.suscripcion.altas_por_mes = d.suscripcion.altas_por_mes.map((x) => x * f);
      else d.ventas_dia_por_mes = d.ventas_dia_por_mes.map((x) => x * f);
    } else if (clave === "costos") {
      for (const p of d.productos) {
        if (v.porcentaje) p.costos_variables = p.costos_variables.map((r) => ({ ...r, monto: r.monto * (1 + v.numero / 100) }));
        else p.costos_variables.push({ concepto: "cambio con --si", monto: v.numero, fuente: "estimado", fecha: null });
      }
    } else if (clave === "fijos") {
      if (v.porcentaje) d.costos_fijos_mes = d.costos_fijos_mes.map((r) => ({ ...r, monto: r.monto * (1 + v.numero / 100) }));
      else d.costos_fijos_mes.push({ concepto: "cambio con --si", monto: v.numero, fuente: "estimado", fecha: null });
    } else if (clave === "sueldo") d.sueldo_dueno_mes = mover(d.sueldo_dueno_mes);
    else if (clave === "capacidad") d.capacidad_dia = mover(d.capacidad_dia);
  }
  return d;
}

// ---------------------------------------------------------------------------------------------------------------
// Cálculo
// ---------------------------------------------------------------------------------------------------------------
// Ajustes de la bisección: multiplican precio, ventas, costos variables o fijos sin tocar los datos.
const SIN_AJUSTE = { precio: 1, ventas: 1, costos: 1, fijos: 1 };

function porProducto(d, aj) {
  const cc = d.comision_cobro || { porcentaje: 0, fijo: 0 };
  return d.productos.map((p) => {
    const cobrado = aCentavos(p.precio) * aj.precio;
    const neto = d.precios_incluyen_iva ? cobrado / (1 + d.iva) : cobrado;
    const comision = (cc.porcentaje || 0) * cobrado + aCentavos(cc.fijo || 0);
    const insumos = p.costos_variables.reduce((s, r) => s + aCentavos(r.monto), 0);
    const variable = (insumos + comision) * aj.costos;
    return { nombre: p.nombre, mezcla: p.mezcla, neto, variable, contribucion: neto - variable };
  });
}

function factorMes(d, m) {
  if (!Array.isArray(d.estacionalidad)) return 1;
  return d.estacionalidad[(d.mes_inicio - 1 + m) % 12];
}

// Corre la proyección completa con unos ajustes. Devuelve centavos (sin redondear hasta el final).
function proyectar(d, meses, aj = SIN_AJUSTE) {
  const prods = porProducto(d, aj);
  const pond = (k) => prods.reduce((s, p) => s + p.mezcla * p[k], 0);
  const neto = pond("neto");
  const variable = pond("variable");
  const contribucion = neto - variable;
  const fijosLista = d.costos_fijos_mes.reduce((s, r) => s + aCentavos(r.monto), 0);
  const fijos = (fijosLista + aCentavos(d.sueldo_dueno_mes)) * aj.fijos;
  const inversion = d.inversion_inicial.reduce((s, r) => s + aCentavos(r.monto), 0);
  let caja = -inversion;
  let activos = 0;
  const filas = [];
  for (let m = 0; m < meses; m++) {
    let unidades;
    if (d.modelo === "suscripcion") {
      activos = activos * (1 - d.suscripcion.cancelacion_mensual) + d.suscripcion.altas_por_mes[m] * aj.ventas * factorMes(d, m);
      unidades = activos;
    } else unidades = d.ventas_dia_por_mes[m] * aj.ventas * d.dias_operacion_mes * factorMes(d, m);
    const ingreso = unidades * neto;
    const cv = unidades * variable;
    const utilidad = ingreso - cv - fijos;
    caja += utilidad;
    filas.push({ mes: m + 1, unidades, ingreso, cv, fijos, utilidad, caja });
  }
  return { prods, neto, variable, contribucion, fijos, fijosLista, inversion, filas, cajaFinal: caja };
}

// Bisección: el cambio más grande (fracción) que la variable aguanta antes de que la caja final llegue a 0.
function colchon(d, meses, clave) {
  const base = proyectar(d, meses).cajaFinal;
  if (base <= 0) return 0;
  const baja = clave === "precio" || clave === "ventas";
  const tope = baja ? 1 : LIMITE_BISECCION;
  const ajuste = (x) => ({ ...SIN_AJUSTE, [clave]: baja ? 1 - x : 1 + x });
  if (proyectar(d, meses, ajuste(tope)).cajaFinal > 0) return null;
  let lo = 0;
  let hi = tope;
  while (hi - lo > TOLERANCIA) {
    const mid = (lo + hi) / 2;
    if (proyectar(d, meses, ajuste(mid)).cajaFinal > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// Renglones de costo (variables, fijos, inversión y comisión) cuya fecha queda a más de DIAS_COSTO_VIEJO días de hoy.
function costosViejos(d, hoy) {
  const dia = (f) => Date.UTC(Number(f.slice(0, 4)), Number(f.slice(5, 7)) - 1, Number(f.slice(8, 10)));
  const fecha = /^\d{4}-\d{2}-\d{2}$/;
  if (!fecha.test(String(hoy))) return [];
  const renglones = [
    ...d.productos.flatMap((p) => p.costos_variables ?? []),
    ...(d.costos_fijos_mes ?? []),
    ...(d.inversion_inicial ?? []),
    ...(d.comision_cobro ? [{ concepto: "comisión de cobro", ...d.comision_cobro }] : []),
  ];
  return renglones
    .filter((r) => r && typeof r.fecha === "string" && fecha.test(r.fecha) && (dia(hoy) - dia(r.fecha)) / 86400000 > DIAS_COSTO_VIEJO)
    .map((r) => ({ concepto: r.concepto ?? "?", fecha: r.fecha }));
}

export function calcular(datos, { meses = HORIZONTE_MESES, hoy = null } = {}) {
  const d = datos;
  const p = proyectar(d, meses);
  const dias = d.dias_operacion_mes;
  const esSusc = d.modelo === "suscripcion";
  // En unidad, el equilibrio son ventas al día (se compara con lo que puedes atender). En suscripción el cliente paga
  // cada mes, así que el equilibrio son suscriptores activos (fijos / lo que deja cada uno al mes) y no se compara
  // con capacidad_dia, que mide servicios al día.
  const equilibrioDia = !esSusc && p.contribucion > 0 ? p.fijos / (p.contribucion * dias) : null;
  const equilibrioSusc = esSusc && p.contribucion > 0 ? p.fijos / p.contribucion : null;
  // Altas (clientes nuevos) del último mes del plan: es lo que marketing y el veredicto tienen que conseguir cada mes.
  const altasUlt = esSusc ? d.suscripcion.altas_por_mes[meses - 1] * factorMes(d, meses - 1) : null;
  const ultima = p.filas[p.filas.length - 1];
  const cajaMinima = Math.min(0, ...p.filas.map((f) => f.caja), -p.inversion);
  const recup = p.filas.find((f) => f.caja >= 0);

  // Parte estimada: del costo del último mes (variable + fijos con sueldo), qué parte viene de renglones «estimado».
  const unidadesUlt = ultima.unidades;
  let estimadoVar = 0;
  for (const prod of d.productos) {
    const est = prod.costos_variables.filter((r) => r.fuente === "estimado").reduce((s, r) => s + aCentavos(r.monto), 0);
    estimadoVar += prod.mezcla * est * unidadesUlt;
  }
  if (d.comision_cobro && d.comision_cobro.fuente === "estimado") {
    const prods = porProducto(d, SIN_AJUSTE);
    const cc = d.comision_cobro;
    for (let i = 0; i < prods.length; i++) {
      const cobrado = aCentavos(d.productos[i].precio);
      estimadoVar += prods[i].mezcla * ((cc.porcentaje || 0) * cobrado + aCentavos(cc.fijo || 0)) * unidadesUlt;
    }
  }
  const estimadoFijo = d.costos_fijos_mes.filter((r) => r.fuente === "estimado").reduce((s, r) => s + aCentavos(r.monto), 0);
  const costoUlt = ultima.cv + ultima.fijos;
  const parteEstimada = costoUlt > 0 ? (estimadoVar + estimadoFijo) / costoUlt : 0;

  const colchones = {};
  for (const k of ["precio", "ventas", "costos_variables", "fijos"]) {
    const clave = k === "costos_variables" ? "costos" : k;
    colchones[k] = r3(colchon(d, meses, clave));
  }
  const conValor = Object.entries(colchones).filter(([, v]) => v !== null);
  // Si la caja final ya es 0 o menos, los cuatro colchones valen 0 y el «más chico» saldría por simple orden de empate:
  // no hay colchón más corto que señalar, ya no cierra.
  const yaNoCierra = p.cajaFinal <= 0;
  const linea = yaNoCierra ? null : conValor.length ? [...conValor].sort((a, b) => a[1] - b[1])[0][0] : null;
  const notaColchones = yaNoCierra ? "ya no cierra: no hay colchón que medir" : null;

  // Tope de adquisición. En unidad: la mitad de lo que deja un cliente en sus compras de 3 meses. En suscripción el
  // cliente paga muchos meses, así que el tope sale de su valor de vida entre VALOR_DE_VIDA_MIN (la misma regla de pulgar
  // de la alerta valor_de_vida_bajo), sin pasar de lo que se recupera en CLIENTE_MESES_MAX meses (la de cliente_lento):
  // un costo por cliente bajo ese tope no prende ninguna de las dos alertas.
  const compras = d.compras_por_cliente_3_meses || 1;
  const tope = esSusc
    ? Math.min(p.contribucion / d.suscripcion.cancelacion_mensual / VALOR_DE_VIDA_MIN, p.contribucion * CLIENTE_MESES_MAX)
    : p.contribucion * compras * PARTE_PARA_ADQUIRIR;

  let susc = null;
  if (d.modelo === "suscripcion") {
    const s = d.suscripcion;
    const vida = p.contribucion / s.cancelacion_mensual;
    const recuperar = p.contribucion > 0 ? aCentavos(s.costo_adquisicion) / p.contribucion : null;
    susc = {
      activos_al_final: r2(ultima.unidades),
      contribucion_mensual: aPesos(p.contribucion),
      valor_de_vida: aPesos(vida),
      costo_adquisicion: s.costo_adquisicion,
      meses_para_recuperar_cliente: recuperar === null ? null : r2(recuperar),
      equilibrio_suscriptores: r2(equilibrioSusc),
      altas_mes_en_plan: r2(altasUlt),
    };
  }

  const alertas = [];
  const alerta = (id, texto) => alertas.push({ id, texto });
  const negativos = p.prods.filter((x) => x.contribucion <= 0).map((x) => x.nombre);
  if (p.contribucion <= 0 || negativos.length)
    alerta("contribucion_negativa", `Cada venta deja 0 o menos${negativos.length ? ` en: ${negativos.join(", ")}` : ""}. Vender más agranda la pérdida.`);
  if (!esSusc && equilibrioDia !== null && equilibrioDia > d.capacidad_dia)
    alerta("equilibrio_sobre_capacidad", `Para no perder necesitas ${r2(equilibrioDia)} ventas al día y solo puedes atender ${d.capacidad_dia}.`);
  // Ventas al día más altas del plan, con la estacionalidad aplicada: es lo que de verdad tendrías que atender.
  const ventasDiaMax = esSusc ? null : Math.max(...p.filas.map((f) => f.unidades / dias));
  if (!esSusc && ventasDiaMax > d.capacidad_dia + 1e-9)
    alerta("plan_sobre_capacidad", `Tu plan de ventas pide hasta ${r2(ventasDiaMax)} servicios al día y solo puedes atender ${d.capacidad_dia}: la caja y la recuperación están calculadas con ventas que no puedes cumplir.`);
  if (-cajaMinima > aCentavos(d.caja_disponible))
    alerta("caja_insuficiente", `Necesitas aguantar ${aPesos(-cajaMinima)} y tienes ${d.caja_disponible}.`);
  if (!recup) alerta("no_recupera", `En ${meses} meses no se recupera lo invertido.`);
  if (d.sueldo_dueno_mes === 0) alerta("sin_sueldo_dueno", "Tu sueldo está en 0: si cierra, cierra porque no te pagas.");
  if (parteEstimada > TOPE_ESTIMADOS) alerta("muchos_estimados", `El ${Math.round(parteEstimada * 100)} % de tus costos son estimados: esto es un borrador.`);
  const viejos = costosViejos(d, hoy ?? fechaLocal());
  if (viejos.length)
    alerta("costo_viejo", `Hay costos con fecha de hace más de ${DIAS_COSTO_VIEJO} días: ${viejos.map((v) => `${v.concepto} (${v.fecha})`).join(", ")}. Vuelve a cotizarlos antes de confiar en la cuenta.`);
  const delgados = conValor.filter(([, v]) => v < COLCHON_DELGADO).map(([k]) => k);
  if (delgados.length) alerta("colchon_delgado", `Poco margen para la mala suerte en: ${delgados.join(", ")}.`);
  if (susc) {
    if (susc.valor_de_vida < VALOR_DE_VIDA_MIN * susc.costo_adquisicion)
      alerta("valor_de_vida_bajo", `Un cliente deja ${susc.valor_de_vida} en su vida y conseguirlo cuesta ${susc.costo_adquisicion} (regla de pulgar: al menos ${VALOR_DE_VIDA_MIN} veces).`);
    if (equilibrioSusc !== null && ultima.unidades < equilibrioSusc)
      alerta("suscriptores_bajo_equilibrio", `Al final del plan tienes ${r2(ultima.unidades)} suscriptores activos y para no perder necesitas ${r2(equilibrioSusc)}.`);
    if (susc.meses_para_recuperar_cliente === null || susc.meses_para_recuperar_cliente > CLIENTE_MESES_MAX)
      alerta("cliente_lento", `Recuperar lo que cuesta un cliente toma más de ${CLIENTE_MESES_MAX} meses.`);
  }

  return {
    moneda: d.moneda ?? null,
    region: d.region ?? null,
    modelo: d.modelo,
    horizonte_meses: meses,
    generado: hoy ?? fechaLocal(),
    por_producto: p.prods.map((x) => ({
      nombre: x.nombre,
      precio_neto: aPesos(x.neto),
      costo_variable: aPesos(x.variable),
      contribucion: aPesos(x.contribucion),
      contribucion_pct: x.neto > 0 ? r3(x.contribucion / x.neto) : null,
    })),
    contribucion_ponderada: aPesos(p.contribucion),
    fijos_mes_total: aPesos(p.fijos),
    equilibrio_unidades_dia: r2(equilibrioDia),
    equilibrio_pct_capacidad: equilibrioDia === null ? null : r3(equilibrioDia / d.capacidad_dia),
    meses: p.filas.map((f) => ({
      mes: f.mes,
      unidades: r2(f.unidades),
      ingreso_neto: aPesos(f.ingreso),
      costo_variable: aPesos(f.cv),
      fijos: aPesos(f.fijos),
      utilidad: aPesos(f.utilidad),
      caja_acumulada: aPesos(f.caja),
    })),
    caja_minima: aPesos(cajaMinima),
    caja_necesaria: aPesos(-cajaMinima),
    caja_disponible: d.caja_disponible,
    mes_recuperacion: recup ? recup.mes : null,
    utilidad_horizonte: aPesos(p.cajaFinal),
    margen_en_plan: ultima.ingreso > 0 ? r3(ultima.utilidad / ultima.ingreso) : null,
    colchones,
    colchon_mas_corto: linea,
    nota_colchones: notaColchones,
    parte_estimada: r3(parteEstimada),
    tope_adquisicion: aPesos(tope),
    // Ventas nuevas del último mes: en unidad son las unidades vendidas; en suscripción, las altas (no los activos,
    // que incluyen a quienes ya pagaban de antes y no hay que volver a conseguir).
    ventas_mes_en_plan: r2(esSusc ? altasUlt : ultima.unidades),
    equilibrio_suscriptores: r2(equilibrioSusc),
    capacidad_dia: d.capacidad_dia,
    // El veredicto las usa para no aprobar un plan que pide más ventas de las que puedes atender.
    dias_operacion_mes: dias,
    ventas_dia_max_en_plan: esSusc ? null : r2(ventasDiaMax),
    sueldo_dueno_mes: d.sueldo_dueno_mes,
    // Viajan al resultado para que marketing (presupuesto.mjs) y el veredicto calculen la misma tasa necesaria.
    modelo: d.modelo,
    compras_por_cliente_3_meses: esNum(d.compras_por_cliente_3_meses) ? d.compras_por_cliente_3_meses : null,
    alertas,
    suscripcion: susc,
  };
}

export function aCsv(res) {
  const enc = "mes,unidades,ingreso_neto,costo_variable,fijos,utilidad,caja_acumulada";
  return [enc, ...res.meses.map((m) => [m.mes, m.unidades, m.ingreso_neto, m.costo_variable, m.fijos, m.utilidad, m.caja_acumulada].join(","))].join("\n") + "\n";
}

function dinero(n, res) {
  try {
    return new Intl.NumberFormat(res.region || "es-MX", { style: "currency", currency: res.moneda || "MXN" }).format(n);
  } catch {
    return String(n);
  }
}

function texto(res) {
  const pct = (x) => (x === null ? "más de 500 %" : `${(x * 100).toFixed(1)} %`);
  const l = [];
  l.push(`Contribución por venta: ${dinero(res.contribucion_ponderada, res)}`);
  l.push(`Fijos del mes (con tu sueldo): ${dinero(res.fijos_mes_total, res)}`);
  if (res.modelo === "suscripcion")
    l.push(res.equilibrio_suscriptores === null ? "Sin punto de equilibrio: cada suscriptor deja 0 o menos al mes." :
      `Equilibrio: ${res.equilibrio_suscriptores} suscriptores activos (al final del plan tienes ${res.suscripcion.activos_al_final})`);
  else
    l.push(res.equilibrio_unidades_dia === null ? "Sin punto de equilibrio: cada venta deja 0 o menos." :
      `Equilibrio: ${res.equilibrio_unidades_dia} ventas al día (${pct(res.equilibrio_pct_capacidad)} de tu capacidad)`);
  l.push(`Caja necesaria: ${dinero(res.caja_necesaria, res)} · disponible: ${dinero(res.caja_disponible, res)}`);
  l.push(`Recuperas lo invertido en el mes: ${res.mes_recuperacion ?? `no, dentro de ${res.horizonte_meses} meses`}`);
  l.push(`Caja al final de ${res.horizonte_meses} meses: ${dinero(res.utilidad_horizonte, res)}`);
  l.push(`Colchones: precio ${pct(res.colchones.precio)} · ventas ${pct(res.colchones.ventas)} · costos variables ${pct(res.colchones.costos_variables)} · fijos ${pct(res.colchones.fijos)}`);
  l.push(`Colchón más corto: ${res.colchon_mas_corto ?? res.nota_colchones ?? "ninguna (todas aguantan más de 500 %)"}`);
  if (res.cambios_si) l.push(`Con --si ${res.cambios_si.join(" ")}: precio ${res.precios_con_si.map((p) => `${p.nombre} ${dinero(p.precio, res)}`).join(" · ")}`);
  l.push(res.alertas.length ? `Alertas: ${res.alertas.map((a) => a.id).join(", ")}` : "Alertas: ninguna");
  return l.join("\n");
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
  if (!a.entrada) {
    console.error("Error de uso: falta --entrada <numeros.json>. Corre con --help.");
    return 2;
  }
  const meses = a.meses === undefined ? HORIZONTE_MESES : Number(a.meses);
  if (!Number.isInteger(meses) || meses < MESES_MIN || meses > MESES_MAX) {
    console.error(`Error de uso: --meses debe ser un entero entre ${MESES_MIN} y ${MESES_MAX}.`);
    return 2;
  }
  if (a.hoy && !/^\d{4}-\d{2}-\d{2}$/.test(a.hoy)) {
    console.error("Error de uso: --hoy va como AAAA-MM-DD.");
    return 2;
  }
  let datos;
  try {
    datos = JSON.parse(fs.readFileSync(a.entrada, "utf8"));
  } catch (e) {
    console.error(e.code === "ENOENT" ? `Error de uso: no existe ${a.entrada}.` : `No pude leer ${a.entrada} como JSON: ${e.message}`);
    return e.code === "ENOENT" ? 2 : 1;
  }
  const errores = validar(datos, meses);
  if (errores.length) {
    console.error("Tus datos no pasan:\n" + errores.map((x) => `- ${x}`).join("\n"));
    return 1;
  }
  let d;
  try {
    d = aplicarSi(datos, a.si);
  } catch (e) {
    console.error(`Error de uso: ${e.message}`);
    return 2;
  }
  const despues = validar(d, meses);
  if (despues.length) {
    console.error("Con ese cambio los datos dejan de tener sentido:\n" + despues.map((x) => `- ${x}`).join("\n"));
    return 1;
  }
  const res = calcular(d, { meses, hoy: a.hoy });
  if (a.si.length) {
    res.cambios_si = a.si;
    // Lo que de verdad se usó, para que se vea si el cambio se leyó como querías.
    res.precios_con_si = d.productos.map((p) => ({ nombre: p.nombre, precio: r2(p.precio) }));
  }
  if (a.salida) fs.writeFileSync(a.salida, JSON.stringify(res, null, 2) + "\n");
  if (a.csv) fs.writeFileSync(a.csv, aCsv(res));
  console.log(a.json ? JSON.stringify(res, null, 2) : texto(res));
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
