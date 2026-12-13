#!/usr/bin/env node
// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// veredicto.mjs — da el veredicto del plan con solo tres frases posibles: «Los números cierran», «Así no cierran» o
// «Faltan datos». Habla de las cuentas, no del futuro: nunca dice cuánto vas a ganar. Lee las piezas más recientes de
// trabajo/ (resultado.json de cfo, resumen.json del panel, presupuesto.json de marketing, prueba.json de lanzamiento)
// y las líneas de calibración de memoria/aprendizajes.md. Corre siete revisiones; el panel simulado solo puede vetar.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Si para no perder tienes que trabajar a más del 85 % de lo que puedes atender, un mal mes te tumba.
export const HOLGURA_CAPACIDAD = 0.85;
// Un 10 % de aire sobre la caja necesaria, para lo que el arranque siempre trae de más.
export const COLCHON_CAJA = 1.1;
// Menos de 15 % de colchón en cualquier variable es depender de que todo salga perfecto (el mismo límite de cfo).
export const COLCHON_MINIMO = 0.15;
// Con más del 40 % de costos estimados no se puede afirmar que cierra (el mismo límite de cfo).
export const TOPE_ESTIMADOS = 0.4;
// z de un intervalo de confianza del 95 % (el nivel más usado en estadística). Con él se calcula el intervalo de
// Wilson, que se porta bien con muestras chicas y con tasas cerca de 0, como las de una preventa.
export const Z = 1.96;
// Un panel con menos de 20 respuestas válidas da un intervalo tan ancho que no dice nada (± 20 puntos o más).
export const PANEL_MINIMO = 20;
// Si llegó menos del 80 % de las respuestas pedidas, el panel quedó a medias y no cuenta como evidencia.
export const PANEL_PARTE_VALIDA = 0.8;
// Debajo de 40 respuestas (panel) o 50 personas que vieron la prueba, el resultado sirve pero se avisa: es poca gente.
export const MUESTRA_CHICA_PANEL = 40;
// Una prueba real que vieron menos de 30 personas no cuenta como evidencia: con 0 de 5 el extremo alto de Wilson
// ronda 43 % y aprobaría casi cualquier plan. 30 es el mismo mínimo que pide «panel.mjs calibrar» (MIN_REALES).
// Con una prueba así de chica el veredicto vuelve al panel (si lo hay) y avisa con la alerta «prueba_chica».
export const PRUEBA_MINIMA = 30;
export const MUESTRA_CHICA_PRUEBA = 50;

export const FRASES = { cierran: "Los números cierran", asi_no_cierran: "Así no cierran", faltan_datos: "Faltan datos" };
// Piezas que lee el veredicto y lo que miran para saber si quedaron viejas (misma regla que expediente.mjs).
const LEE = { cfo: ["precios", "operaciones"], panel: ["oferta"], marketing: ["cfo", "panel", "competencia", "oferta"], lanzamiento: ["marketing", "operaciones"] };
const PIEZAS = ["junta", "competencia", "panel", "precios", "oferta", "cfo", "marca", "marketing", "operaciones", "lanzamiento", "plan"];
const CARPETA = /^(\d{4}-\d{2}-\d{2})-([a-z][a-z-]*?)(?:-(\d+))?$/;
const CALIBRACION = /^\s*-\s*\[\d{4}-\d{2}-\d{2}\]\s*calibraci[oó]n\b.*?\bfactor\s+(\d+(?:[.,]\d+)?)/i;

const AYUDA = `veredicto.mjs — el veredicto de tu plan: «Los números cierran», «Así no cierran» o «Faltan datos».

Uso:
  node veredicto.mjs --trabajo trabajo [--aprendizajes memoria/aprendizajes.md] [--salida veredicto.json] [--json]
  (opcional, para pisar lo que encuentre en trabajo/: --resultado R.json --resumen P.json --presupuesto M.json --prueba L.json)

Datos obligatorios (si falta uno, «Faltan datos»): resultado.json de cfo con capacidad_dia, caja_disponible,
sueldo_dueno_mes, colchones y parte_estimada; evidencia de demanda (panel completo o prueba con dinero real que vean
al menos ${PRUEBA_MINIMA} personas; con menos, se usa el panel y se avisa); alcance_mes de marketing.
La prueba real pasa solo si la tasa observada alcanza la que pide el plan y la línea de éxito de prueba.json.
Siete revisiones: contribucion, equilibrio, recupera, caja, colchon, estimados, demanda. El panel solo puede vetar.

Salida: 0 = los números cierran · 1 = así no cierran, o faltan datos · 2 = error de uso.`;

export class ErrorUso extends Error {}

const esNumero = (v) => typeof v === "number" && Number.isFinite(v);
const pct = (x) => `${(x * 100).toFixed(1)} %`;

// Tasa de quienes ven la oferta que tienen que comprar. Si cada cliente compra varias veces en tres meses, una parte
// de las ventas del mes son recompras y hacen falta menos clientes nuevos: se divide entre las compras al mes (mínimo
// 1). En suscripción ventas_mes_en_plan ya son altas (clientes nuevos): la recompra no aplica. Copia idéntica en
// marketing/scripts/presupuesto.mjs (tests/presupuesto.test.mjs las compara).
export function tasaNecesariaDe(ventasMes, alcance, compras3m, suscripcion) {
  const recompra = suscripcion ? 1 : Math.max(1, (compras3m ?? 0) / 3);
  return ventasMes / (alcance * recompra);
}

export function wilson(exitos, n, z = Z) {
  if (!(n > 0)) return null;
  const p = exitos / n;
  const z2 = z * z;
  const centro = (p + z2 / (2 * n)) / (1 + z2 / n);
  const margen = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return [Math.max(0, centro - margen), Math.min(1, centro + margen)];
}

export function factorDeAprendizajes(texto) {
  const f = [];
  for (const l of String(texto ?? "").split("\n")) {
    const m = CALIBRACION.exec(l);
    if (m) f.push(Number(m[1].replace(",", ".")));
  }
  if (!f.length) return null;
  f.sort((a, b) => a - b);
  const mitad = Math.floor(f.length / 2);
  return f.length % 2 ? f[mitad] : (f[mitad - 1] + f[mitad]) / 2;
}

// Lee trabajo/ y devuelve, por pieza, la carpeta que manda (aprobada más reciente; si no hay, el borrador más reciente).
export function piezasDeTrabajo(trabajo) {
  const todas = [];
  if (!trabajo || !fs.existsSync(trabajo)) return { elegidas: {}, todas };
  for (const nombre of fs.readdirSync(trabajo).sort()) {
    const m = CARPETA.exec(nombre);
    if (!m || !PIEZAS.includes(m[2])) continue;
    const dir = path.join(trabajo, nombre);
    const recibo = path.join(dir, "recibo.md");
    if (!fs.existsSync(recibo)) continue;
    const t = fs.readFileSync(recibo, "utf8");
    // «Fecha:» y «Estado:» pueden venir en negritas de Markdown (**Estado:** aprobado): los asteriscos se saltan.
    const fecha = /Fecha:\s*\**\s*(\d{4}-\d{2}-\d{2})/.exec(t)?.[1] ?? m[1];
    const est = (/Estado:\s*\**\s*([a-záéíóú]+)/i.exec(t)?.[1] ?? "").toLowerCase();
    const estado = est.startsWith("aprobad") ? "aprobado" : est.startsWith("descartad") ? "descartado" : "borrador";
    todas.push({ pieza: m[2], carpeta: nombre, dir, fecha, estado, vuelta: Number(m[3] ?? 1) });
  }
  const nueva = (a, b) => (a.fecha !== b.fecha ? (a.fecha > b.fecha ? a : b) : a.vuelta >= b.vuelta ? a : b);
  const elegidas = {};
  for (const p of PIEZAS) {
    const de = todas.filter((c) => c.pieza === p && c.estado !== "descartado");
    const ap = de.filter((c) => c.estado === "aprobado");
    const pool = ap.length ? ap : de;
    if (pool.length) elegidas[p] = pool.reduce(nueva);
  }
  for (const [p, deps] of Object.entries(LEE)) {
    const e = elegidas[p];
    if (!e) continue;
    e.vieja = deps.some((d) => todas.some((c) => c.pieza === d && c.estado === "aprobado" && c.fecha > e.fecha));
  }
  return { elegidas, todas };
}

function leerJsonSi(ruta) {
  if (!ruta || !fs.existsSync(ruta)) return { datos: null, ruta: null };
  try {
    return { datos: JSON.parse(fs.readFileSync(ruta, "utf8")), ruta };
  } catch {
    return { datos: null, ruta, roto: true };
  }
}

function resultadoValido(r) {
  return !!r && Array.isArray(r.por_producto) && r.por_producto.length > 0 && esNumero(r.caja_necesaria) && esNumero(r.ventas_mes_en_plan) && "mes_recuperacion" in r;
}

// Núcleo puro: recibe los datos ya leídos y decide. Así se prueba sin archivos.
export function decidir({ resultado = null, numeros = null, resumen = null, presupuesto = null, prueba = null, factorAprendizajes = null, viejas = [], borradores = [] }) {
  const faltan = [];
  const alertas = [];
  const revisiones = [];
  const r = resultadoValido(resultado) ? resultado : null;
  if (!r) faltan.push({ id: "resultado", texto: "resultado.json de cfo (las cuentas del negocio)", skill: "cfo" });
  const susc = !!r && (r.modelo === "suscripcion" || (r.modelo == null && !!r.suscripcion));
  if (r && !susc && !esNumero(r.capacidad_dia)) faltan.push({ id: "capacidad_dia", texto: "cuántas ventas puedes atender al día (capacidad_dia)", skill: "operaciones" });
  if (r && !esNumero(r.caja_disponible)) faltan.push({ id: "caja_disponible", texto: "cuánto dinero tienes para arrancar (caja_disponible)", skill: "cfo" });
  if (r && !esNumero(r.sueldo_dueno_mes)) faltan.push({ id: "sueldo_dueno_mes", texto: "tu sueldo como dueño, dicho explícito (puede ser 0)", skill: "cfo" });
  if (r && r.sueldo_dueno_mes === 0) alertas.push({ id: "sin_sueldo_dueno", texto: "Las cuentas no incluyen tu sueldo: si cierran, cierran porque no te pagas." });

  const alcance = presupuesto && esNumero(presupuesto.alcance_mes) && presupuesto.alcance_mes > 0 ? presupuesto.alcance_mes : null;
  if (alcance == null) faltan.push({ id: "alcance_mes", texto: "cuánta gente distinta verá tu oferta al mes (alcance_mes)", skill: "marketing" });

  // Evidencia de demanda: la prueba con dinero real manda; si no hay, el panel (solo si está completo y no complaciente).
  // Se exige que la prueba sea posible: enteros, vieron > 0 y 0 ≤ compraron ≤ vieron. Un error de dedo (20 de 10)
  // daría un intervalo sin sentido y no puede contar como evidencia a favor.
  let real = null;
  let pruebaRota = null;
  let pruebaChica = null;
  if (prueba && prueba.resultado) {
    const { vieron, compraron } = prueba.resultado;
    if (!Number.isInteger(vieron) || vieron <= 0) pruebaRota = `«vieron» debe ser un entero mayor que 0 (llegó ${JSON.stringify(vieron)})`;
    else if (!Number.isInteger(compraron) || compraron < 0) pruebaRota = `«compraron» debe ser un entero de 0 en adelante (llegó ${JSON.stringify(compraron)})`;
    else if (compraron > vieron) pruebaRota = `compraron (${compraron}) no puede ser más que vieron (${vieron})`;
    else if (vieron < PRUEBA_MINIMA) pruebaChica = vieron;
    else real = prueba.resultado;
  }
  let panelUtil = null;
  if (pruebaChica !== null) {
    const { compraron } = prueba.resultado;
    alertas.push({ id: "prueba_chica", texto: `La prueba real la vieron ${pruebaChica} personas (pagaron ${compraron}): hacen falta al menos ${PRUEBA_MINIMA} para que cuente como evidencia, así que el veredicto usa el panel. Repite la prueba con más gente.` });
  }
  if (pruebaRota) {
    faltan.push({ id: "demanda", texto: `una prueba real con números posibles: ${pruebaRota}. Corrige prueba.json`, skill: "lanzamiento" });
  } else if (pruebaChica !== null && !resumen) {
    faltan.push({ id: "demanda", texto: `una prueba real que vean al menos ${PRUEBA_MINIMA} personas (la tuya la vieron ${pruebaChica}), o un panel completo: con tan poca gente no se puede decir nada de la demanda`, skill: "lanzamiento o panel-compradores" });
  } else if (!real && resumen) {
    const nv = resumen.n_validos;
    const np = resumen.n_pedidos ?? nv;
    const complaciente = resumen.complacencia && resumen.complacencia.alerta === true;
    const completo = esNumero(nv) && nv >= PANEL_MINIMO && (!esNumero(np) || np === 0 || nv / np >= PANEL_PARTE_VALIDA);
    if (complaciente) faltan.push({ id: "demanda", texto: "un panel que no sea complaciente (el de ahora compró hasta al triple de precio)", skill: "panel-compradores" });
    else if (!completo) faltan.push({ id: "demanda", texto: "un panel completo (llegaron muy pocas respuestas)", skill: "panel-compradores" });
    else panelUtil = resumen;
  } else if (!real) {
    faltan.push({ id: "demanda", texto: "alguna evidencia de demanda: un panel completo o una prueba con dinero real", skill: "panel-compradores o lanzamiento" });
  }

  let evidencia = "ninguna";
  let tasaNecesaria = null;
  if (r) {
    const prod = r.por_producto;
    const malos = prod.filter((p) => !(esNumero(p.contribucion) && p.contribucion > 0));
    revisiones.push({ id: "contribucion", estado: malos.length ? "no_pasa" : "pasa", valor: Math.min(...prod.map((p) => (esNumero(p.contribucion) ? p.contribucion : -Infinity))), limite: 0, texto: malos.length ? `Hay productos que pierden con cada venta: ${malos.map((p) => p.nombre).join(", ")}.` : "Cada producto deja algo después de sus costos por venta.", skill: "precios, oferta" });

    const cap = esNumero(r.capacidad_dia) ? r.capacidad_dia : null;
    if (susc) {
      // En suscripción el equilibrio son suscriptores activos, no ventas al día: se compara con los activos al final.
      const eq = r.equilibrio_suscriptores ?? r.suscripcion?.equilibrio_suscriptores ?? null;
      const activos = r.suscripcion?.activos_al_final ?? null;
      const pasa = esNumero(eq) && esNumero(activos) && activos >= eq;
      revisiones.push({ id: "equilibrio", estado: pasa ? "pasa" : "no_pasa", valor: esNumero(eq) ? eq : null, limite: esNumero(activos) ? activos : null, texto: esNumero(eq) ? `Necesitas ${eq} suscriptores activos para no perder; al final del plan tienes ${activos ?? "?"}.` : "No hay punto de equilibrio: cada suscriptor deja 0 o menos al mes.", skill: "precios, cfo" });
    } else if (cap != null) {
      const eq = r.equilibrio_unidades_dia;
      const lim = HOLGURA_CAPACIDAD * cap;
      const limR = Math.round(lim * 100) / 100;
      // El plan de ventas también tiene que caber en lo que atiendes: si pide más, la caja y la recuperación de
      // resultado.json están calculadas con ventas imposibles y no pueden aprobar nada.
      const planDia = esNumero(r.ventas_dia_max_en_plan) ? r.ventas_dia_max_en_plan
        : esNumero(r.dias_operacion_mes) && r.dias_operacion_mes > 0 && Array.isArray(r.meses) && r.meses.length ? Math.max(...r.meses.map((m) => (esNumero(m.unidades) ? m.unidades : 0))) / r.dias_operacion_mes
        : esNumero(r.dias_operacion_mes) && r.dias_operacion_mes > 0 ? r.ventas_mes_en_plan / r.dias_operacion_mes : null;
      const avisoPlan = Array.isArray(r.alertas) && r.alertas.some((a) => a && a.id === "plan_sobre_capacidad");
      const planSobre = avisoPlan || (planDia != null && planDia > cap + 1e-9);
      const pasa = esNumero(eq) && eq <= lim && !planSobre;
      const textoEq = esNumero(eq) ? `Necesitas ${eq} ventas al día para no perder; el límite es ${limR} (85 % de lo que atiendes).` : "No hay punto de equilibrio: la contribución no alcanza.";
      const textoPlan = planSobre ? ` Tu plan de ventas pide ${planDia != null ? `hasta ${Math.round(planDia * 100) / 100}` : "más de"} ventas al día y solo atiendes ${cap}: la caja y la recuperación están calculadas con ventas que no puedes cumplir. Baja el plan a tu capacidad o súbela, y vuelve a correr numeros.mjs.` : "";
      revisiones.push({ id: "equilibrio", estado: pasa ? "pasa" : "no_pasa", valor: esNumero(eq) ? eq : null, limite: limR, ventas_dia_plan: planDia == null ? null : Math.round(planDia * 100) / 100, plan_sobre_capacidad: planSobre, texto: textoEq + textoPlan, skill: "operaciones, precios" });
    }
    const rec = r.mes_recuperacion;
    revisiones.push({ id: "recupera", estado: esNumero(rec) ? "pasa" : "no_pasa", valor: rec ?? null, limite: r.horizonte_meses ?? null, texto: esNumero(rec) ? `Recuperas lo invertido en el mes ${rec}.` : "No recuperas lo invertido dentro del horizonte.", skill: "cfo" });

    if (esNumero(r.caja_disponible)) {
      const lim = COLCHON_CAJA * r.caja_necesaria;
      const limR = Math.round(lim * 100) / 100;
      revisiones.push({ id: "caja", estado: r.caja_disponible >= lim ? "pasa" : "no_pasa", valor: r.caja_disponible, limite: limR, texto: `Tienes ${r.caja_disponible} y necesitas al menos ${limR} (la caja necesaria más 10 %).`, skill: "cfo, lanzamiento" });
    }
    const col = Object.entries(r.colchones ?? {});
    // Un colchón null quiere decir «más de 500 %»: no es el más chico.
    const conValor = col.filter(([, v]) => esNumero(v));
    if (conValor.length) {
      const [nombre, min] = conValor.reduce((a, b) => (b[1] < a[1] ? b : a));
      revisiones.push({ id: "colchon", estado: min >= COLCHON_MINIMO ? "pasa" : "no_pasa", valor: min, limite: COLCHON_MINIMO, texto: `El colchón más chico es ${nombre}: aguanta ${pct(min)} antes de dejar de cerrar (mínimo 15 %).`, skill: "precios, cfo" });
    } else if (col.length) {
      revisiones.push({ id: "colchon", estado: "pasa", valor: null, limite: COLCHON_MINIMO, texto: "Todas las variables aguantan más de 500 %.", skill: "precios, cfo" });
    } else {
      // Sin colchones no se puede hacer la revisión: es un dato faltante, no una revisión que se salta.
      faltan.push({ id: "colchones", texto: "los colchones de resultado.json (cuánto aguanta cada variable); vuelve a correr numeros.mjs", skill: "cfo" });
    }
    if (esNumero(r.parte_estimada)) {
      revisiones.push({ id: "estimados", estado: r.parte_estimada <= TOPE_ESTIMADOS ? "pasa" : "no_pasa", valor: r.parte_estimada, limite: TOPE_ESTIMADOS, texto: `${pct(r.parte_estimada)} de tus costos son estimados (tope 40 %).`, skill: "operaciones" });
    } else {
      faltan.push({ id: "parte_estimada", texto: "qué parte de tus costos es estimada (parte_estimada de resultado.json); vuelve a correr numeros.mjs", skill: "cfo" });
    }

    if (alcance != null) {
      const compras = numeros && esNumero(numeros.compras_por_cliente_3_meses) ? numeros.compras_por_cliente_3_meses : esNumero(r.compras_por_cliente_3_meses) ? r.compras_por_cliente_3_meses : null;
      // La misma fórmula que presupuesto.mjs (marketing), para que las dos muestren la misma tasa.
      tasaNecesaria = tasaNecesariaDe(r.ventas_mes_en_plan, alcance, compras, susc);
      if (real) {
        const iv = wilson(real.compraron, real.vieron);
        const observada = real.compraron / real.vieron;
        const base = { id: "demanda", valor: Math.round(observada * 10000) / 10000, limite: Math.round(tasaNecesaria * 10000) / 10000, skill: "panel-compradores, oferta, lanzamiento", intervalo: iv.map((x) => Math.round(x * 10000) / 10000) };
        // La línea de éxito se escribió antes de la prueba (lanzamiento): si la tasa observada no la alcanza, no se
        // cumplió, aunque el plan pida menos. Se compara como tasa: 16 de 140 contra 8 de 100 es 11.4 % contra 8 %.
        const ld = prueba.linea_de_exito;
        const lineaValida = !!ld && Number.isInteger(ld.vieron) && ld.vieron > 0 && Number.isInteger(ld.compraron) && ld.compraron >= 0 && ld.compraron <= ld.vieron;
        const tasaLinea = lineaValida ? ld.compraron / ld.vieron : null;
        if (!lineaValida) alertas.push({ id: "sin_linea_de_exito", texto: "prueba.json no trae una linea_de_exito válida (vieron y compraron escritos antes de la prueba): no se puede decir si la prueba cumplió lo que se había pactado." });
        if (real.compraron === 0) {
          // Nadie pagó: aunque el extremo alto del intervalo toque la tasa, cero ventas no es evidencia a favor.
          revisiones.push({ ...base, estado: "no_pasa", texto: `En la prueba real nadie pagó (0 de ${real.vieron}): sin una sola venta no se puede afirmar que la oferta se vende a la tasa que pide el plan (${pct(tasaNecesaria)}).` });
        } else if (observada < tasaNecesaria) {
          // Solo pasa si lo que de verdad pasó alcanza la tasa del plan; que el extremo alto del intervalo la toque no basta.
          revisiones.push({ ...base, estado: "no_pasa", texto: `En la prueba real pagaron ${real.compraron} de ${real.vieron} (${pct(observada)}); el plan pide ${pct(tasaNecesaria)} y lo observado queda por debajo.` });
        } else if (tasaLinea !== null && observada < tasaLinea) {
          revisiones.push({ ...base, estado: "no_pasa", linea_de_exito: ld, texto: `En la prueba real pagaron ${real.compraron} de ${real.vieron} (${pct(observada)}); la línea de éxito escrita antes era ${ld.compraron} de ${ld.vieron} (${pct(tasaLinea)}) y no se cumplió.` });
        } else {
          revisiones.push({ ...base, estado: "pasa", texto: `En la prueba real pagaron ${real.compraron} de ${real.vieron} (entre ${pct(iv[0])} y ${pct(iv[1])}); el plan pide ${pct(tasaNecesaria)}.` });
          if (iv[0] < tasaNecesaria) alertas.push({ id: "demanda_no_concluyente", texto: "La prueba real no contradice el plan, pero tampoco lo confirma: el intervalo cruza la tasa necesaria." });
        }
        evidencia = "real";
        if (real.vieron < MUESTRA_CHICA_PRUEBA) alertas.push({ id: "muestra_chica", texto: `La prueba la vieron ${real.vieron} personas: es poca gente para afirmar mucho.` });
      } else if (panelUtil) {
        const iv = Array.isArray(panelUtil.intervalo) && panelUtil.intervalo.length === 2 ? panelUtil.intervalo : wilson(panelUtil.compran, panelUtil.n_validos);
        const factor = esNumero(panelUtil.factor_calibracion) ? panelUtil.factor_calibracion : factorAprendizajes;
        // La tasa puntual del panel ya es un techo (los compradores simulados tienden a decir que sí); el extremo alto
        // de Wilson sería un techo encima de otro techo y con 0 de 24 rondaría 13.8 %, así que casi nunca vetaría.
        const tasaPanel = esNumero(panelUtil.tasa) ? panelUtil.tasa : panelUtil.compran / panelUtil.n_validos;
        const techo = tasaPanel * (esNumero(factor) ? factor : 1);
        const base = { id: "demanda", valor: Math.round(techo * 10000) / 10000, limite: Math.round(tasaNecesaria * 10000) / 10000, skill: "panel-compradores, oferta, lanzamiento", factor_calibracion: factor ?? null, intervalo: iv.map((x) => Math.round(x * 10000) / 10000) };
        if (panelUtil.compran === 0) {
          // Nadie compró en el panel: igual que con la prueba real, cero compras nunca aprueba la demanda.
          revisiones.push({ ...base, estado: "no_pasa", texto: `En el panel simulado nadie compró (0 de ${panelUtil.n_validos}): ni en papel hay señal de que la oferta se venda a la tasa que pide el plan (${pct(tasaNecesaria)}).` });
        } else if (techo < tasaNecesaria) {
          revisiones.push({ ...base, estado: "no_pasa", texto: `Ni la tasa del panel simulado (${pct(techo)}), que ya es un techo, llega a la tasa que pide el plan (${pct(tasaNecesaria)}).` });
        } else {
          revisiones.push({ ...base, estado: "pasa", texto: `La tasa del panel simulado (${pct(techo)}, un techo) no contradice la tasa que pide el plan (${pct(tasaNecesaria)}).` });
          alertas.push({ id: "solo_simulado", texto: "En papel; falta la prueba con dinero real." });
        }
        evidencia = "simulada";
        if (panelUtil.n_validos < MUESTRA_CHICA_PANEL) alertas.push({ id: "muestra_chica", texto: `El panel tiene ${panelUtil.n_validos} respuestas válidas: el intervalo es ancho.` });
      } else {
        revisiones.push({ id: "demanda", estado: "sin_dato", valor: null, limite: Math.round(tasaNecesaria * 10000) / 10000, texto: "No hay evidencia de demanda que cuente.", skill: "panel-compradores, lanzamiento" });
      }
    }
  }
  for (const v of viejas) alertas.push({ id: "pieza_vieja", texto: `La pieza ${v} quedó vieja: algo de lo que depende cambió después.` });
  for (const b of borradores) alertas.push({ id: "pieza_borrador", texto: `Uso el borrador de ${b}: todavía no está aprobado.` });

  let veredicto;
  if (faltan.length) veredicto = "faltan_datos";
  else if (revisiones.some((x) => x.estado !== "pasa")) veredicto = "asi_no_cierran";
  else veredicto = "cierran";
  return {
    veredicto,
    frase: FRASES[veredicto],
    revisiones,
    faltan,
    evidencia_demanda: evidencia,
    tasa_necesaria: tasaNecesaria == null ? null : Math.round(tasaNecesaria * 10000) / 10000,
    alertas,
  };
}

export function desdeArchivos(op) {
  const { elegidas } = piezasDeTrabajo(op.trabajo);
  const en = (pieza, archivo) => (elegidas[pieza] ? path.join(elegidas[pieza].dir, archivo) : null);
  const rRes = leerJsonSi(op.resultado ?? en("cfo", "resultado.json"));
  const rNum = leerJsonSi(en("cfo", "numeros.json"));
  const rPan = leerJsonSi(op.resumen ?? en("panel", "resumen.json"));
  const rPre = leerJsonSi(op.presupuesto ?? en("marketing", "presupuesto.json"));
  const rPru = leerJsonSi(op.prueba ?? en("lanzamiento", "prueba.json"));
  const fa = op.aprendizajes && fs.existsSync(op.aprendizajes) ? factorDeAprendizajes(fs.readFileSync(op.aprendizajes, "utf8")) : null;
  const usadas = ["cfo", "panel", "marketing", "lanzamiento"].filter((p) => elegidas[p]);
  const out = decidir({
    resultado: rRes.datos,
    numeros: rNum.datos,
    resumen: rPan.datos,
    presupuesto: rPre.datos,
    prueba: rPru.datos,
    factorAprendizajes: fa,
    viejas: usadas.filter((p) => elegidas[p].vieja),
    borradores: usadas.filter((p) => elegidas[p].estado !== "aprobado"),
  });
  out.fuentes = { resultado: rRes.ruta, numeros: rNum.ruta, resumen: rPan.ruta, presupuesto: rPre.ruta, prueba: rPru.ruta, aprendizajes: fa != null ? op.aprendizajes : null };
  return out;
}

export function aTexto(v) {
  const l = [v.frase + "."];
  if (v.alertas.some((a) => a.id === "solo_simulado")) l.push("En papel; falta la prueba con dinero real.");
  for (const f of v.faltan) l.push(`Falta: ${f.texto} → skill ${f.skill}`);
  for (const r of v.revisiones) l.push(`${r.estado === "pasa" ? "Pasa" : r.estado === "no_pasa" ? "No pasa" : "Sin dato"} · ${r.id}: ${r.texto}`);
  for (const a of v.alertas) if (a.id !== "solo_simulado") l.push(`Aviso (${a.id}): ${a.texto}`);
  return l.join("\n");
}

function leerArgs(argv) {
  const op = { trabajo: null, aprendizajes: null, salida: null, resultado: null, resumen: null, presupuesto: null, prueba: null, json: false, ayuda: false };
  const conValor = { "--trabajo": "trabajo", "--aprendizajes": "aprendizajes", "--salida": "salida", "--resultado": "resultado", "--resumen": "resumen", "--presupuesto": "presupuesto", "--prueba": "prueba" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") op.ayuda = true;
    else if (a === "--json") op.json = true;
    else if (conValor[a]) {
      const v = argv[++i];
      if (v === undefined) throw new ErrorUso(`Falta el valor de ${a}.`);
      op[conValor[a]] = v;
    } else throw new ErrorUso(`Opción desconocida: ${a}`);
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
    if (!op.trabajo && !op.resultado) throw new ErrorUso("Pasa --trabajo (la carpeta trabajo/) o los archivos sueltos. Mira --help.");
    if (op.trabajo && !fs.existsSync(op.trabajo)) throw new ErrorUso(`No encontré la carpeta ${op.trabajo}.`);
    const v = desdeArchivos(op);
    if (op.salida) {
      fs.mkdirSync(path.dirname(path.resolve(op.salida)), { recursive: true });
      fs.writeFileSync(op.salida, JSON.stringify(v, null, 2) + "\n");
    }
    console.log(op.json ? JSON.stringify(v, null, 2) : aTexto(v));
    return v.veredicto === "cierran" ? 0 : 1;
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
